import { recordRequestActivity } from "./activityEventService.js";
import { AUDIT_ACTIONS } from "../constants/auditActions.js";
import ReportRequest from "../models/ReportRequest.js";

import ApiError from "../utils/ApiError.js";

import {
  REPORT_REQUEST_STATUS as STATUS,
  EMERGENCY_LIMITS,
} from "../constants/reportRequestConstants.js";

import {
  getEmergencyConfig,
} from "../config/emergencyConfig.js";

// ==========================================
// INTERNAL HELPERS
// ==========================================

const isValidDate = (value) => {
  return (
    value instanceof Date &&
    Number.isFinite(value.getTime())
  );
};

const isValidReason = (value) => {
  if (typeof value !== "string") {
    return false;
  }

  const length = value.trim().length;

  return (
    length >= EMERGENCY_LIMITS.MIN_REASON_LENGTH &&
    length <= EMERGENCY_LIMITS.MAX_REASON_LENGTH
  );
};

// ==========================================
// 1. VALIDATE EMERGENCY REQUEST INPUT
// ==========================================

export const validateEmergencyInput = (
  data = {}
) => {
  const {
    isEmergency = false,
    emergencyReason = "",
  } = data;

  if (typeof isEmergency !== "boolean") {
    throw new ApiError(
      400,
      "isEmergency must be a boolean"
    );
  }

  if (typeof emergencyReason !== "string") {
    throw new ApiError(
      400,
      "Emergency reason must be a string"
    );
  }

  const reason = emergencyReason.trim();

  if (!isEmergency) {
    if (reason) {
      throw new ApiError(
        400,
        "Emergency reason is only allowed for emergency requests"
      );
    }

    return {
      isEmergency: false,
      emergencyReason: "",
    };
  }

  if (!isValidReason(reason)) {
    throw new ApiError(
      400,
      `Emergency reason must contain ${
        EMERGENCY_LIMITS.MIN_REASON_LENGTH
      } to ${
        EMERGENCY_LIMITS.MAX_REASON_LENGTH
      } characters`
    );
  }

  return {
    isEmergency: true,
    emergencyReason: reason,
  };
};

// ==========================================
// 2. BUILD EMERGENCY GRANT FIELDS
// ==========================================

export const buildEmergencyGrantFields = ({
  request,
  approvedBy,
  reportId,
  now = new Date(),
}) => {
  if (
    !request ||
    request.isEmergency !== true ||
    request.status !== STATUS.PENDING ||
    request.isActive !== true ||
    request.revokedAt != null ||
    request.consentDecidedAt != null ||
    request.accessGrantedAt != null
  ) {
    throw new ApiError(
      409,
      "Emergency request is not eligible for approval"
    );
  }

  if (
    !approvedBy ||
    String(request.recipientDoctorId) !==
      String(approvedBy) ||
    String(request.requesterDoctorId) ===
      String(approvedBy)
  ) {
    throw new ApiError(
      403,
      "Emergency authorization is forbidden"
    );
  }

  if (!reportId || !isValidDate(now)) {
    throw new ApiError(
      400,
      "Valid report and approval date are required"
    );
  }

  if (!isValidReason(request.emergencyReason)) {
    throw new ApiError(
      400,
      "Valid emergency justification required"
    );
  }

  const { durationMs } = getEmergencyConfig();

  const accessExpiresAt = new Date(
    now.getTime() + durationMs
  );

  return {
    reportId,

    status: STATUS.EMERGENCY_GRANTED,

    emergencyApprovedAt: now,
    emergencyApprovedBy: approvedBy,

    consentBypassed: true,

    consentDecidedAt: null,
    consentDecisionMessage: "",

    respondedAt: now,
    accessGrantedAt: now,
    accessExpiresAt,

    isActive: true,
  };
};

// ==========================================
// 3. CHECK ACTIVE EMERGENCY ACCESS
// ==========================================

export const hasValidEmergencyAccess = (
  request,
  now = new Date()
) => {
  if (
    !request ||
    !isValidDate(now) ||
    request.isEmergency !== true ||
    request.status !== STATUS.EMERGENCY_GRANTED ||
    request.consentBypassed !== true ||
    request.isActive !== true ||
    request.revokedAt != null ||
    request.expiredAt != null
  ) {
    return false;
  }

  if (
    !request.reportId ||
    !request.requesterDoctorId ||
    !request.recipientDoctorId ||
    !request.patientId ||
    !request.emergencyApprovedBy
  ) {
    return false;
  }

  if (
    String(request.requesterDoctorId) ===
      String(request.recipientDoctorId) ||
    String(request.emergencyApprovedBy) !==
      String(request.recipientDoctorId)
  ) {
    return false;
  }

  if (
    !isValidReason(request.emergencyReason) ||
    request.consentDecidedAt != null ||
    !isValidDate(request.emergencyApprovedAt) ||
    !isValidDate(request.accessGrantedAt) ||
    !isValidDate(request.accessExpiresAt)
  ) {
    return false;
  }

  if (
    request.emergencyApprovedAt.getTime() !==
      request.accessGrantedAt.getTime()
  ) {
    return false;
  }

  if (
    request.accessExpiresAt.getTime() <=
      request.accessGrantedAt.getTime() ||
    request.accessExpiresAt.getTime() -
      request.accessGrantedAt.getTime() >
      24 * 60 * 60 * 1000
  ) {
    return false;
  }

  if (
    request.accessGrantedAt.getTime() >
    now.getTime()
  ) {
    return false;
  }

  return (
    request.accessExpiresAt.getTime() >
    now.getTime()
  );
};

// ==========================================
// 4. CHECK NORMAL AND EMERGENCY GRANTS
// ==========================================

export const hasValidSharedAccess = (
  request,
  now = new Date()
) => {
  if (
    !request ||
    !isValidDate(now) ||
    request.isActive !== true ||
    !request.reportId ||
    request.revokedAt != null
  ) {
    return false;
  }

  // Emergency grant

  if (
    request.status === STATUS.EMERGENCY_GRANTED ||
    request.isEmergency === true ||
    request.consentBypassed === true
  ) {
    return hasValidEmergencyAccess(request, now);
  }

  // Existing Phase 9 normal consent grant

  if (
    request.status !== STATUS.APPROVED ||
    !isValidDate(request.consentDecidedAt) ||
    !isValidDate(request.accessGrantedAt) ||
    request.accessGrantedAt.getTime() >
      now.getTime()
  ) {
    return false;
  }

  return (
    request.consentDecidedAt.getTime() <=
    request.accessGrantedAt.getTime()
  );
};

// ==========================================
// 5. EXPIRE EMERGENCY REQUESTS
// ==========================================

export const expireEmergencyRequests = async (
  now = new Date()
) => {
  if (!isValidDate(now)) {
    throw new Error("Invalid expiry date");
  }

  let expiredCount = 0;

  // Update one matching grant at a time so every emitted event belongs to
  // a state transition actually won by this job (including concurrent jobs).
  while (true) {
    const expired = await ReportRequest.findOneAndUpdate(
      {
        isEmergency: true,
        status: STATUS.EMERGENCY_GRANTED,
        isActive: true,
        accessExpiresAt: { $type: "date", $lte: now },
      },
      { $set: { status: STATUS.EXPIRED, isActive: false, expiredAt: now } },
      { returnDocument: "after", sort: { accessExpiresAt: 1, _id: 1 } }
    ).select("_id patientId requesterDoctorId recipientDoctorId reportId");

    if (!expired) break;
    expiredCount += 1;

    await recordRequestActivity(
      AUDIT_ACTIONS.EMERGENCY_EXPIRED, expired, null, "system",
      [expired.patientId, expired.requesterDoctorId, expired.recipientDoctorId]
    );
  }

  return expiredCount;
};
