import mongoose from "mongoose";

import User from "../models/User.js";
import ReportRequest from "../models/ReportRequest.js";
import DoctorPatient from "../models/DoctorPatient.js";

import MedicalReport, {
  REPORT_STATUS,
} from "../models/MedicalReport.js";

import {
  REPORT_REQUEST_STATUS,
} from "../constants/reportRequestConstants.js";

import ApiError from "../utils/ApiError.js";

import {
  hasValidSharedAccess,
} from "./emergencyService.js";

// ==========================================
// ID VALIDATION
// ==========================================

export const validateObjectId = (
  id,

  fieldName = "ID"
) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new ApiError(
      400,
      `Invalid ${fieldName}`
    );
  }

  return String(id);
};

// ==========================================
// AUTHENTICATED USER VALIDATION
// ==========================================

export const getActiveActor = async (actor) => {
  const actorId = actor?._id || actor?.id;

  if (!actorId) {
    throw new ApiError(
      401,
      "Authentication required"
    );
  }

  validateObjectId(
    actorId,

    "user ID"
  );

  const user = await User.findOne({
    _id: actorId,

    isActive: true,
  })
    .select(
      "_id role isActive mustChangePassword"
    )
    .lean();

  if (!user) {
    throw new ApiError(
      401,
      "Account is unavailable"
    );
  }

  if (user.mustChangePassword) {
    throw new ApiError(
      403,
      "Password change required"
    );
  }

  return user;
};

// ==========================================
// VERIFY DOCTOR UPLOAD PERMISSION
// ==========================================


export const assertCanUploadReport = async (
  actor,
  patientId
) => {
  // Verify active doctor account
  const doctor = await getActiveActor(actor);

  if (doctor.role !== "doctor") {
    throw new ApiError(
      403,
      "Only doctors can upload medical reports"
    );
  }

  // Validate patient ID
  validateObjectId(patientId, "patient ID");

  // Verify active patient account
  const patient = await User.findOne({
    _id: patientId,
    role: "patient",
    isActive: true,
  })
    .select("_id")
    .lean();

  if (!patient) {
    throw new ApiError(
      404,
      "Patient not found"
    );
  }

  // Verify approved relationship
  // Compatible with Phase 5 DoctorPatient model
  const relationship = await DoctorPatient.exists({
    doctor: doctor._id,
    patient: patient._id,
    status: "approved",
  });

  if (!relationship) {
    throw new ApiError(
      403,
      "An approved doctor-patient relationship is required"
    );
  }

  return {
    doctorId: doctor._id,
    patientId: patient._id,
  };
};


// ==========================================
// REPORT ACCESS FILTER
// ==========================================

export const buildReportAccessFilter = (
  user
) => {
  if (user.role === "doctor") {
    return {
      doctorId: user._id,

      status: REPORT_STATUS.ACTIVE,
    };
  }

  if (user.role === "patient") {
    return {
      patientId: user._id,

      status: REPORT_STATUS.ACTIVE,
    };
  }

  throw new ApiError(
    403,
    "Medical report access is not permitted"
  );
};

// ==========================================
// FIND AUTHORIZED REPORT
// ==========================================

export const getAccessibleReport = async (
  actor,

  reportId,

  options = {}
) => {
  validateObjectId(
    reportId,

    "report ID"
  );

  const user = await getActiveActor(actor);

  const filter = buildReportAccessFilter(user);

  let query = MedicalReport.findOne({
    _id: reportId,

    ...filter,
  });

  if (options.includeStorageFields === true) {
    query = query.select(
      [
        "+originalFileHash",

        "+stegoImageHash",

        "+stegoImageSize",

        "+cloudinaryPublicId",

        "+cloudinaryAssetId",

        "+cloudinaryResourceType",

        "+cloudinaryDeliveryType",
      ].join(" ")
    );
  }

  const report = await query;

  if (!report) {
    throw new ApiError(
      404,
      "Medical report not found"
    );
  }

  return report;
};

// ==========================================
// FIND AUTHORIZED SHARED MEDICAL REPORT
// PHASE 9 + PHASE 10
// ==========================================

export const getSharedAccessibleReport = async (
  actor,
  requestId,
  expectedReportId = null,
  {
    includeStorageFields = false,
  } = {},
) => {

  // ==========================================
  // 1. VERIFY AUTHENTICATED DOCTOR
  // ==========================================

  const doctor = await getActiveActor(actor);

  if (doctor.role !== "doctor") {
    throw new ApiError(
      403,
      "Only authorized doctors can access shared reports"
    );
  }

  // ==========================================
  // 2. VALIDATE OBJECT IDS
  // ==========================================

  validateObjectId(requestId, "request ID");

  if (expectedReportId !== null) {
    validateObjectId(
      expectedReportId,
      "report ID"
    );
  }

  // ==========================================
  // 3. FIND NORMAL OR EMERGENCY GRANT
  // ==========================================

  const request = await ReportRequest.findOne({
    _id: requestId,

    requesterDoctorId: doctor._id,

    status: {
      $in: [
        REPORT_REQUEST_STATUS.APPROVED,

        REPORT_REQUEST_STATUS.EMERGENCY_GRANTED,
      ],
    },

    isActive: true,
    // Phase 11
    revokedAt: null,
    expiredAt: null,
  });

  // ==========================================
  // 4. VALIDATE CURRENT ACCESS POLICY
  // ==========================================

  if (
    !request ||
    !hasValidSharedAccess(request)
  ) {
    throw new ApiError(
      403,
      "Valid shared report access is required"
    );
  }

  // ==========================================
  // 5. VERIFY REQUESTED REPORT ID
  // ==========================================

  if (
    expectedReportId !== null &&
    String(request.reportId) !==
      String(expectedReportId)
  ) {
    throw new ApiError(
      403,
      "Access grant does not cover this report"
    );
  }

  // ==========================================
  // 6. VERIFY ACTIVE PARTICIPANTS
  // ==========================================

  const [
    requester,
    recipient,
    patient,
  ] = await Promise.all([
    User.exists({
      _id: doctor._id,

      role: "doctor",

      isActive: true,
    }),

    User.exists({
      _id: request.recipientDoctorId,

      role: "doctor",

      isActive: true,
    }),

    User.exists({
      _id: request.patientId,

      role: "patient",

      isActive: true,
    }),
  ]);

  if (
    !requester ||
    !recipient ||
    !patient
  ) {
    throw new ApiError(
      403,
      "One or more participants are inactive"
    );
  }

  // ==========================================
  // 7. VERIFY APPROVED RELATIONSHIPS
  // ==========================================

  const [
    requesterRelationship,
    recipientRelationship,
  ] = await Promise.all([
    DoctorPatient.exists({
      doctor: request.requesterDoctorId,

      patient: request.patientId,

      status: "approved",
    }),

    DoctorPatient.exists({
      doctor: request.recipientDoctorId,

      patient: request.patientId,

      status: "approved",
    }),
  ]);

  if (
    !requesterRelationship ||
    !recipientRelationship
  ) {
    throw new ApiError(
      403,
      "Approved doctor-patient relationships required"
    );
  }

  // ==========================================
  // 8. VERIFY EXACT REPORT OWNERSHIP
  // ==========================================

  let reportQuery = MedicalReport.findOne({
    _id: request.reportId,

    patientId: request.patientId,

    doctorId: request.recipientDoctorId,

    status: REPORT_STATUS.ACTIVE,
  });

  // ==========================================
  // 9. INCLUDE PROTECTED STORAGE FIELDS
  // ==========================================

  if (includeStorageFields === true) {
    reportQuery = reportQuery.select(
      [
        "+originalFileHash",

        "+stegoImageHash",

        "+stegoImageSize",

        "+cloudinaryPublicId",

        "+cloudinaryAssetId",

        "+cloudinaryResourceType",

        "+cloudinaryDeliveryType",
      ].join(" ")
    );
  }

  const report = await reportQuery;

  if (!report) {
    throw new ApiError(
      404,
      "Shared medical report is unavailable"
    );
  }

  // ==========================================
  // 10. RECHECK AUTHORIZATION
  // ==========================================

  const currentGrant = await ReportRequest.findOne({
    _id: request._id,

    requesterDoctorId: doctor._id,

    recipientDoctorId: report.doctorId,

    reportId: report._id,

    patientId: report.patientId,

    status: {
      $in: [
        REPORT_REQUEST_STATUS.APPROVED,

        REPORT_REQUEST_STATUS.EMERGENCY_GRANTED,
      ],
    },

    isActive: true,
     // Phase 11
    revokedAt: null,
    expiredAt: null,
  });

  // Recheck normal consent or emergency access.
  // Also rejects expired and revoked grants.

  if (
    !currentGrant ||
    !hasValidSharedAccess(currentGrant)
  ) {
    throw new ApiError(
      403,
      "Report access is no longer available"
    );
  }

  // ==========================================
  // 11. RETURN AUTHORIZED MEDICAL REPORT
  // ==========================================

  return report;
};