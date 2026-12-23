import ReportRequest from "../models/ReportRequest.js";
import MedicalReport from "../models/MedicalReport.js";
import ApiError from "../utils/ApiError.js";
import { REPORT_REQUEST_STATUS as STATUS } from "../constants/reportRequestConstants.js";
import {
  getActiveActor,
  getSharedAccessibleReport,
  validateObjectId,
} from "./accessService.js";
import { serializeMedicalReport } from "./reportService.js";

const REQUEST_FIELDS = `
  _id
  requesterDoctorId
  recipientDoctorId
  patientId
  reportId
  purpose
  status
  responseMessage
  respondedAt
  cancelledAt
  consentDecidedAt
  consentDecisionMessage
  accessGrantedAt
  isActive
  createdAt
  updatedAt

  isEmergency
  emergencyReason
  emergencyApprovedAt
  emergencyApprovedBy
  consentBypassed
  accessExpiresAt
  revokedAt
  revokedBy
  expiredAt
`;

const REPORT_FIELDS =
  "_id doctorId patientId title description reportType originalFileName " +
  "mimeType fileSize status createdAt updatedAt";

export const serializeConsentRequest = (request, report = null) => ({
  _id: request._id,
  requesterDoctorId: request.requesterDoctorId,
  recipientDoctorId: request.recipientDoctorId,
  patientId: request.patientId,
  reportId: request.reportId,
  purpose: request.purpose,
  status: request.status,
  responseMessage: request.responseMessage || "",
  respondedAt: request.respondedAt ?? null,
  cancelledAt: request.cancelledAt ?? null,
  consentDecidedAt: request.consentDecidedAt ?? null,
  consentDecisionMessage: request.consentDecisionMessage || "",
  accessGrantedAt: request.accessGrantedAt ?? null,
  isActive: request.isActive,
  createdAt: request.createdAt,
  updatedAt: request.updatedAt,
  report: report ? serializeMedicalReport(report) : null,
  isEmergency: request.isEmergency === true,
  emergencyReason: request.emergencyReason || "",
  emergencyApprovedAt: request.emergencyApprovedAt ?? null,
  emergencyApprovedBy: request.emergencyApprovedBy ?? null,
  consentBypassed: request.consentBypassed === true,
  accessExpiresAt: request.accessExpiresAt ?? null,
  revokedAt: request.revokedAt ?? null,
  revokedBy: request.revokedBy ?? null,
  expiredAt: request.expiredAt ?? null,
});

const requireRole = async (actor, role) => {
  const user = await getActiveActor(actor);
  if (user.role !== role) {
    throw new ApiError(403, "Access forbidden");
  }
  return user;
};

const getPagination = (page = 1, limit = 10) => {
  const p = Number(page);
  const l = Number(limit);
  if (
    !["string", "number"].includes(typeof page) ||
    !["string", "number"].includes(typeof limit) ||
    !Number.isSafeInteger(p) ||
    p < 1 ||
    p > 10000 ||
    !Number.isSafeInteger(l) ||
    l < 1 ||
    l > 50
  ) {
    throw new ApiError(400, "Invalid pagination parameters");
  }
  return { page: p, limit: l, skip: (p - 1) * l };
};

const pageInfo = ({ page, limit }, total) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
  hasNextPage: page * limit < total,
  hasPreviousPage: page > 1,
});

const pendingFilter = (patientId) => ({
  patientId,
  isActive: true,
  status: STATUS.AWAITING_CONSENT,
});

const historyFilter = (patientId) => ({
  patientId,
  consentDecidedAt: { $type: "date" },
});

// Query only reports that belong to the authenticated patient.
// A historic request can have an unavailable report.
const attachPatientReports = async (requests, patientId) => {
  const reportIds = requests.map((r) => r.reportId).filter(Boolean);
  const reports = reportIds.length
    ? await MedicalReport.find({
        _id: { $in: reportIds },
        patientId,
      })
        .select(REPORT_FIELDS)
        .lean()
    : [];
  const byId = new Map(reports.map((r) => [String(r._id), r]));
  return requests.map((request) => {
    const report = byId.get(String(request.reportId));
    const matches =
      report && String(report.doctorId) === String(request.recipientDoctorId);
    return serializeConsentRequest(request, matches ? report : null);
  });
};

const listPatientRequests = async ({ actor, page, limit }, filterFactory) => {
  const patient = await requireRole(actor, "patient");
  const pagination = getPagination(page, limit);
  const filter = filterFactory(patient._id);
  const [requests, total] = await Promise.all([
    ReportRequest.find(filter)
      .select(REQUEST_FIELDS)
      .sort({ createdAt: -1, _id: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .lean(),
    ReportRequest.countDocuments(filter),
  ]);
  const data = await attachPatientReports(requests, patient._id);
  return { data, pagination: pageInfo(pagination, total) };
};

export const getPendingConsents = async (options) =>
  listPatientRequests(options, pendingFilter);

export const getConsentHistory = async (options) =>
  listPatientRequests(options, historyFilter);

export const getConsentDetails = async ({ actor, requestId }) => {
  const patient = await requireRole(actor, "patient");
  validateObjectId(requestId, "request ID");
  const request = await ReportRequest.findOne({
    _id: requestId,
    patientId: patient._id,
    $or: [
      { status: STATUS.AWAITING_CONSENT, isActive: true },
      { consentDecidedAt: { $type: "date" } },
    ],
  })
    .select(REQUEST_FIELDS)
    .lean();
  if (!request) throw new ApiError(404, "Consent request not found");
  const [data] = await attachPatientReports([request], patient._id);
  return data;
};

const sharedFilter = (doctorId) => {
  const now = new Date();

  return {
    requesterDoctorId: doctorId,

    isActive: true,

    reportId: {
      $ne: null,
    },

    accessGrantedAt: {
      $type: "date",
      $lte: now,
    },

    revokedAt: null,

    $or: [
      // Normal patient-approved grants

      {
        status: STATUS.APPROVED,

        isEmergency: {
          $ne: true,
        },

        consentBypassed: {
          $ne: true,
        },

        consentDecidedAt: {
          $type: "date",
        },
      },

      // Temporary emergency grants

      {
        status: STATUS.EMERGENCY_GRANTED,

        isEmergency: true,

        consentBypassed: true,

        consentDecidedAt: null,

        accessExpiresAt: {
          $type: "date",
          $gt: now,
        },
      },
    ],
  };
};

const isAccessDenial = (error) =>
  error instanceof ApiError && [403, 404].includes(error.statusCode);

export const getSharedReports = async ({ actor, page, limit }) => {
  const doctor = await requireRole(actor, "doctor");
  const pagination = getPagination(page, limit);
  const filter = sharedFilter(doctor._id);
  const [requests, totalGrants] = await Promise.all([
    ReportRequest.find(filter)
      .select(REQUEST_FIELDS)
      .sort({ accessGrantedAt: -1, _id: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .lean(),
    ReportRequest.countDocuments(filter),
  ]);

  // Check current authorization before exposing any report metadata.
  // Limit bounds the work. A page may contain fewer records if a grant
  // is no longer usable (e.g. an inactive doctor or relationship).
  const data = [];
  for (const request of requests) {
    try {
      const report = await getSharedAccessibleReport(
        doctor,
        request._id,
        request.reportId,
      );
      data.push(serializeConsentRequest(request, report));
    } catch (error) {
      if (!isAccessDenial(error)) throw error;
    }
  }
  return {
    data,
    pagination: {
      ...pageInfo(pagination, totalGrants),
      totalGrants,
      returned: data.length,
    },
  };
};

export const getSharedReportDetails = async ({ actor, requestId }) => {
  const doctor = await requireRole(actor, "doctor");
  validateObjectId(requestId, "request ID");
  const request = await ReportRequest.findOne({
    _id: requestId,
    ...sharedFilter(doctor._id),
  })
    .select(REQUEST_FIELDS)
    .lean();
  if (!request) throw new ApiError(403, "Approved patient consent required");
  const report = await getSharedAccessibleReport(
    doctor,
    request._id,
    request.reportId,
  );
  return serializeConsentRequest(request, report);
};
