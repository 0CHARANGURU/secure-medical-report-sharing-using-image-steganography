import { recordRequestActivity } from "./activityEventService.js";
import { AUDIT_ACTIONS } from "../constants/auditActions.js";
import mongoose from "mongoose";

import User from "../models/User.js";
import MedicalReport from "../models/MedicalReport.js";
import ReportRequest from "../models/ReportRequest.js";
import DoctorPatient from "../models/DoctorPatient.js";

import ApiError from "../utils/ApiError.js";

import {
  REPORT_REQUEST_STATUS,
} from "../constants/reportRequestConstants.js";


// Validate MongoDB ObjectId

const validateObjectId = (id, fieldName) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new ApiError(400, `Invalid ${fieldName}`);
  }
};


// Validate optional patient message

const normalizeMessage = (message = "") => {
  if (typeof message !== "string") {
    throw new ApiError(400, "Invalid consent message");
  }

  const value = message.trim();

  if (value.length > 500) {
    throw new ApiError(
      400,
      "Consent message cannot exceed 500 characters"
    );
  }

  return value;
};


// Verify authenticated patient

const verifyPatient = async (actor) => {
  if (!actor?._id) {
    throw new ApiError(401, "Authentication required");
  }

  if (actor.role !== "patient") {
    throw new ApiError(
      403,
      "Only patients can provide consent"
    );
  }

  const patient = await User.findOne({
    _id: actor._id,
    role: "patient",
    isActive: true,
  }).select("_id");

  if (!patient) {
    throw new ApiError(
      403,
      "Active patient account not found"
    );
  }

  return patient;
};


// Verify request belongs to the authenticated patient

const getPendingConsentRequest = async (
  patientId,
  requestId
) => {
  validateObjectId(requestId, "request ID");

  const request = await ReportRequest.findOne({
    _id: requestId,
    patientId,
    
  });

  if (!request) {
    throw new ApiError(
      404,
      "Consent request not found"
    );
  }

  if (
  request.status !==
    REPORT_REQUEST_STATUS.AWAITING_CONSENT || !request.isActive
) {
    throw new ApiError(
      409,
      "This request is not awaiting patient consent"
    );
  }

  return request;
};


// Verify both doctors are active

const verifyDoctors = async (request) => {
  if (
    String(request.requesterDoctorId) ===
    String(request.recipientDoctorId)
  ) {
    throw new ApiError(
      400,
      "Invalid doctor participants"
    );
  }

  const [requester, recipient] = await Promise.all([
    User.exists({
      _id: request.requesterDoctorId,
      role: "doctor",
      isActive: true,
    }),

    User.exists({
      _id: request.recipientDoctorId,
      role: "doctor",
      isActive: true,
    }),
  ]);

  if (!requester || !recipient) {
    throw new ApiError(
      409,
      "One or more doctor accounts are inactive"
    );
  }
};


// Verify approved doctor-patient relationships

const verifyRelationships = async (request) => {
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
};


// Verify selected medical report

const verifySelectedReport = async (request) => {
  if (!request.reportId) {
    throw new ApiError(
      409,
      "No medical report has been selected"
    );
  }

  const report = await MedicalReport.findOne({
    _id: request.reportId,
    patientId: request.patientId,
    doctorId: request.recipientDoctorId,
    status: "active",
  }).select("_id patientId doctorId status");

  if (!report) {
    throw new ApiError(
      409,
      "Selected medical report is unavailable"
    );
  }

  return report;
};


// Approve consent

// ========================================
// APPROVE PATIENT CONSENT
// WITH DUPLICATE REPORT PROTECTION
// ========================================

export const approveConsent = async (
  actor,
  requestId,
  message = ""
) => {
  // 1. Validate consent message

  const consentMessage =
    normalizeMessage(message);

  // 2. Verify authenticated patient

  const patient = await verifyPatient(actor);

  // 3. Verify pending consent request

  const request = await getPendingConsentRequest(
    patient._id,

    requestId
  );

  // 4. Verify participating doctors

  await verifyDoctors(request);

  // 5. Verify doctor-patient relationships

  await verifyRelationships(request);

  // 6. Verify selected report ownership

  await verifySelectedReport(request);

  // 7. Prevent duplicate medical report sharing

  const alreadyShared = await ReportRequest.exists({
    _id: {
      $ne: request._id,
    },

    requesterDoctorId:
      request.requesterDoctorId,

    reportId: request.reportId,

    accessGrantedAt: {
      $type: "date",
    },
  });

  if (alreadyShared) {
    throw new ApiError(
      409,
      "This medical report has already been shared with the requesting doctor"
    );
  }

  const now = new Date();

  let approvedRequest;

  try {
    // 8. Atomic patient consent approval

    approvedRequest =
      await ReportRequest.findOneAndUpdate(
        {
          _id: request._id,

          patientId: patient._id,

          requesterDoctorId:
            request.requesterDoctorId,

          recipientDoctorId:
            request.recipientDoctorId,

          reportId: request.reportId,

          status:
            REPORT_REQUEST_STATUS.AWAITING_CONSENT,

          isActive: true,
        },

        {
          $set: {
            status:
              REPORT_REQUEST_STATUS.APPROVED,

            consentDecidedAt: now,

            consentDecisionMessage:
              consentMessage,

            accessGrantedAt: now,
          },
        },

        {
          returnDocument: "after",

          runValidators: true,
        }
      );
  } catch (error) {
    // 9. Handle concurrent duplicate grants

    if (
      error.code === 11000 &&
      (
        error.message?.includes(
          "unique_shared_report_per_doctor"
        ) ||
        (
          error.keyPattern?.requesterDoctorId &&
          error.keyPattern?.reportId
        )
      )
    ) {
      throw new ApiError(
        409,
        "This medical report has already been shared with the requesting doctor"
      );
    }

    throw error;
  }

  // 10. Verify successful update

  if (!approvedRequest) {
    throw new ApiError(
      409,
      "Request has already been updated. Please refresh."
    );
  }

  await recordRequestActivity(AUDIT_ACTIONS.CONSENT_APPROVED, approvedRequest, patient._id, "patient", [approvedRequest.requesterDoctorId, approvedRequest.recipientDoctorId]);
  return approvedRequest;
};


// Deny consent

export const denyConsent = async (
  actor,
  requestId,
  message = ""
) => {
  const consentMessage = normalizeMessage(message);

  const patient = await verifyPatient(actor);

  const request = await getPendingConsentRequest(
    patient._id,
    requestId
  );

  const deniedRequest =
    await ReportRequest.findOneAndUpdate(
      {
        _id: request._id,
        patientId: patient._id,

        requesterDoctorId:
          request.requesterDoctorId,

        recipientDoctorId:
          request.recipientDoctorId,

        reportId: request.reportId,

        status:
          REPORT_REQUEST_STATUS.AWAITING_CONSENT,

        isActive: true,
      },

      {
        $set: {
          status: REPORT_REQUEST_STATUS.DENIED,

          consentDecidedAt: new Date(),

          consentDecisionMessage: consentMessage,

          accessGrantedAt: null,
          
          isActive: false,
        },
      },

      {
        new: true,
        runValidators: true,
      }
    );

  if (!deniedRequest) {
    throw new ApiError(
      409,
      "Request has already been updated. Please refresh."
    );
  }

  await recordRequestActivity(AUDIT_ACTIONS.CONSENT_DENIED, deniedRequest, patient._id, "patient", [deniedRequest.requesterDoctorId, deniedRequest.recipientDoctorId]);
  return deniedRequest;
};
