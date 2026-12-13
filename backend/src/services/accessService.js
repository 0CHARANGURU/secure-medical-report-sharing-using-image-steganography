import mongoose from "mongoose";

import User from "../models/User.js";

import DoctorPatient from "../models/DoctorPatient.js";

import MedicalReport, {
  REPORT_STATUS,
} from "../models/MedicalReport.js";

import ApiError from "../utils/ApiError.js";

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