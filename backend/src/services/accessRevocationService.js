import { recordRequestActivity } from "./activityEventService.js";
import { AUDIT_ACTIONS } from "../constants/auditActions.js";
import mongoose from "mongoose";
import User from "../models/User.js";
import ReportRequest from "../models/ReportRequest.js";
import ApiError from "../utils/ApiError.js";
import { ROLES } from "../constants/roles.js";
import {
  REPORT_REQUEST_STATUS as STATUS,
  GRANTED_REPORT_REQUEST_STATUSES,
} from "../constants/reportRequestConstants.js";

const SAFE_FIELDS = `
  _id requesterDoctorId recipientDoctorId patientId reportId
  status accessGrantedAt isEmergency consentBypassed
  accessExpiresAt expiredAt revokedAt revokedBy revocationReason
  isActive createdAt updatedAt
`;
const USER_FIELDS = "_id userId name role";
const MAX_REASON_LENGTH = 500;

const validateId = (id, name) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new ApiError(400, `Invalid ${name}`);
  }
};

// Verify the database account, not a role supplied by the client.
const verifyPatient = async (patientId) => {
  if (!patientId) throw new ApiError(401, "Authentication required");
  validateId(patientId, "patient ID");
  const patient = await User.exists({
    _id: patientId,
    role: ROLES.PATIENT,
    isActive: true,
  });
  if (!patient) throw new ApiError(403, "Active patient account required");
};

const validateReason = (reason) => {
  if (typeof reason !== "string") {
    throw new ApiError(400, "Revocation reason must be a string");
  }
  const value = reason.trim();
  if (value.length > MAX_REASON_LENGTH) {
    throw new ApiError(400, "Revocation reason cannot exceed 500 characters");
  }
  return value;
};

// Fail closed if the existing Phase 9/10 schema is missing fields.
const verifySchema = () => {
  const fields = [
    "status",
    "isActive",
    "patientId",
    "reportId",
    "accessGrantedAt",
    "isEmergency",
    "consentBypassed",
    "accessExpiresAt",
    "expiredAt",
    "revokedAt",
    "revokedBy",
    "revocationReason",
  ];
  if (fields.some((field) => !ReportRequest.schema.path(field))) {
    throw new ApiError(500, "Report request revocation schema is incomplete");
  }
};

const populateGrant = (query) =>
  query
    .select(SAFE_FIELDS)
    .populate("requesterDoctorId", USER_FIELDS)
    .populate("recipientDoctorId", USER_FIELDS)
    .lean();

const positiveInteger = (value, fallback, maximum) => {
  const n = Number(value === undefined ? fallback : value);
  if (!Number.isSafeInteger(n) || n < 1 || n > maximum) {
    throw new ApiError(400, "Invalid pagination parameters");
  }
  return n;
};

// Status for display only; the Phase 10 expiry job owns EXPIRED writes.
const describeGrant = (grant, now) => {
  const emergency =
    grant.status === STATUS.EMERGENCY_GRANTED ||
    grant.isEmergency === true ||
    grant.consentBypassed === true;
  const granted = GRANTED_REPORT_REQUEST_STATUSES.includes(grant.status);
  const expiry = grant.accessExpiresAt;
  const validExpiry =
    expiry instanceof Date && Number.isFinite(expiry.getTime());
  const expired = emergency && validExpiry && expiry.getTime() <= now.getTime();
  const normal =
    grant.status === STATUS.APPROVED && !emergency && expiry == null;
  const validEmergency =
    grant.isEmergency === true &&
    grant.consentBypassed === true &&
    validExpiry &&
    !expired;
  const canRevoke =
    granted &&
    grant.isActive === true &&
    !grant.revokedAt &&
    !grant.expiredAt &&
    (normal || validEmergency);

  return {
    ...grant,
    effectiveStatus: granted && expired ? STATUS.EXPIRED : grant.status,
    canRevoke,
    revocationMode: canRevoke
      ? validEmergency
        ? "emergency"
        : "normal"
      : null,
  };
};

// Unified, patient-owned permission history; no binary or Cloudinary data.
export const getPatientAccessGrants = async (patientId, options = {}) => {
  verifySchema();
  await verifyPatient(patientId);
  const page = positiveInteger(options.page, 1, 100000);
  const limit = positiveInteger(options.limit, 10, 100);
  const now = new Date();
  const filter = {
    patientId,
    reportId: { $type: "objectId" },
    accessGrantedAt: { $type: "date" },
    status: {
      $in: [...GRANTED_REPORT_REQUEST_STATUSES, STATUS.REVOKED, STATUS.EXPIRED],
    },
  };
  const [grants, total] = await Promise.all([
    populateGrant(ReportRequest.find(filter))
      .sort({ accessGrantedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ReportRequest.countDocuments(filter),
  ]);
  return {
    requests: grants.map((grant) => describeGrant(grant, now)),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

// Pass patientId from authenticated middleware only, never req.body.
// Emergency cancellation intentionally remains in the Phase 10 service.
export const revokeNormalReportAccess = async (
  patientId,
  requestId,
  reason = "",
) => {
  verifySchema();
  await verifyPatient(patientId);
  validateId(requestId, "request ID");
  const revocationReason = validateReason(reason);
  const now = new Date();

  // Single conditional write: patient ownership and state are checked atomically.
  // Existing normal approvals without emergency flags remain compatible.
  const updated = await populateGrant(
    ReportRequest.findOneAndUpdate(
      {
        _id: requestId,
        patientId,
        status: STATUS.APPROVED,
        isActive: true,
        reportId: { $type: "objectId" },
        accessGrantedAt: { $type: "date" },
        isEmergency: { $ne: true },
        consentBypassed: { $ne: true },
        accessExpiresAt: null,
        revokedAt: null,
        expiredAt: null,
      },
      {
        $set: {
          status: STATUS.REVOKED,
          isActive: false,
          revokedAt: now,
          revokedBy: patientId,
          revocationReason,
        },
      },
      { returnDocument: "after", runValidators: true },
    ),
  );

  if (updated) {
    // Existing controller continues sending its Phase 11 revocation email.
    await recordRequestActivity(
      AUDIT_ACTIONS.ACCESS_REVOKED, updated, patientId, "patient",
      [updated.requesterDoctorId, updated.recipientDoctorId], false
    );
    return describeGrant(updated, now);
  }

  const existing = await ReportRequest.findOne({ _id: requestId, patientId })
    .select("status isActive")
    .lean();
  if (!existing) throw new ApiError(404, "Report request not found");
  throw new ApiError(409, "This normal report access is no longer revocable");
};
