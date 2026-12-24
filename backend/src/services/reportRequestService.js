import { recordRequestActivity } from "./activityEventService.js";
import { AUDIT_ACTIONS } from "../constants/auditActions.js";
import User from "../models/User.js";

import DoctorPatient from "../models/DoctorPatient.js";

import MedicalReport from "../models/MedicalReport.js";

import ReportRequest from "../models/ReportRequest.js";

import ApiError from "../utils/ApiError.js";

import { ROLES } from "../constants/roles.js";

import { RELATIONSHIP_STATUS } from "../constants/relationshipStatus.js";

import {
  REPORT_REQUEST_STATUS as STATUS,
  OPEN_REPORT_REQUEST_STATUSES,
} from "../constants/reportRequestConstants.js";

import {
  validateEmergencyInput,
  buildEmergencyGrantFields,
} from "./emergencyService.js";

// ========================================
// SAFE RESPONSE FIELDS
// ========================================

const REQUEST_FIELDS = `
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
    isEmergency
    emergencyReason
    emergencyApprovedAt
    emergencyApprovedBy
    consentBypassed
    accessExpiresAt
    revokedAt
    revokedBy
    expiredAt
    emergencyNotificationReadAt
    revocationReason
    emergencyCancelledBy
    flaggedForReview
    flaggedAt
    isActive
    createdAt
    updatedAt
`;

const USER_FIELDS = "_id userId name role";

// ========================================
// INTERNAL HELPER FUNCTIONS
// ========================================

// Verify active user

const verifyActiveUser = async (userId, role) => {
  const user = await User.findOne({
    _id: userId,
    role,
    isActive: true,
  }).select("_id");

  if (!user) {
    throw new ApiError(404, `Active ${role} account not found`);
  }

  return user;
};

// Verify approved doctor-patient relationship

const verifyRelationship = async (doctorId, patientId, participant) => {
  // Phase 5 DoctorPatient model uses:
  // doctor and patient, NOT doctorId and patientId

  const relationship = await DoctorPatient.exists({
    doctor: doctorId,
    patient: patientId,
    status: RELATIONSHIP_STATUS.APPROVED,
  });

  if (!relationship) {
    throw new ApiError(
      403,
      `Approved doctor-patient relationship required for ${participant}`,
    );
  }

  return relationship;
};

// Validate all request participants

const verifyParticipants = async (
  requesterDoctorId,
  recipientDoctorId,
  patientId,
) => {
  // Verify active accounts

  await Promise.all([
    verifyActiveUser(requesterDoctorId, ROLES.DOCTOR),

    verifyActiveUser(recipientDoctorId, ROLES.DOCTOR),

    verifyActiveUser(patientId, ROLES.PATIENT),
  ]);

  // Verify requesting doctor relationship

  await verifyRelationship(requesterDoctorId, patientId, "requesting doctor");

  // Verify recipient doctor relationship

  await verifyRelationship(recipientDoctorId, patientId, "recipient doctor");
};

// Populate only safe request information

const populateRequest = (query) => {
  return query
    .select(REQUEST_FIELDS)
    .populate("requesterDoctorId", USER_FIELDS)
    .populate("recipientDoctorId", USER_FIELDS)
    .populate("patientId", USER_FIELDS);
};

// Build eligible medical report filter

const buildEligibleReportFilter = (doctorId, patientId) => {
  // Phase 7 MedicalReport model uses
  // doctorId, patientId and status: "active"

  return {
    doctorId,
    patientId,
    status: "active",
  };
};

// ========================================
// PHASE 9 - GET PREVIOUSLY SHARED REPORTS
// ========================================

const getPreviouslySharedReportIds = async (
  requesterDoctorId,
  patientId
) => {
  return ReportRequest.distinct("reportId", {
    requesterDoctorId,

    patientId,

    reportId: {
      $ne: null,
    },

    accessGrantedAt: {
      $type: "date",
    },
  });
};
// ========================================
// 1. CREATE REPORT REQUEST
// ========================================

export const createReportRequest = async (requesterDoctorId, data) => {
  const { recipientDoctorId, patientId, purpose } = data;

  const emergencyData = validateEmergencyInput(data);

  // Prevent self-request
  if (String(requesterDoctorId) === String(recipientDoctorId)) {
    throw new ApiError(400, "You cannot send a report request to yourself");
  }

  // Verify active participants and approved relationships
  await verifyParticipants(requesterDoctorId, recipientDoctorId, patientId);

  // Preserve existing duplicate open request protection
  const existingRequest = await ReportRequest.findOne({
    requesterDoctorId,
    recipientDoctorId,
    patientId,
    isActive: true,
    status: { $in: OPEN_REPORT_REQUEST_STATUSES },
  });

  if (existingRequest) {
    throw new ApiError(
      409,
      "A report request is already pending or awaiting patient consent"
    );
  }

  try {
    const request = await ReportRequest.create({
      requesterDoctorId,
      recipientDoctorId,
      patientId,
      purpose,
      status: STATUS.PENDING,
      isActive: true,

      // Phase 10: request creation never grants access
      isEmergency: emergencyData.isEmergency,
      emergencyReason: emergencyData.emergencyReason,
      consentBypassed: false,
      emergencyApprovedAt: null,
      emergencyApprovedBy: null,
      accessExpiresAt: null,
    });

    await recordRequestActivity(AUDIT_ACTIONS.REPORT_REQUESTED, request, requesterDoctorId, "doctor", [request.recipientDoctorId]);
    return populateRequest(ReportRequest.findById(request._id));
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, "An active report request already exists");
    }

    throw error;
  }
};

// ========================================
// 2. GET SENT REPORT REQUESTS
// ========================================

export const getSentReportRequests = async (doctorId, filters = {}) => {
  const { status, page = 1, limit = 10 } = filters;

  const filter = {
    requesterDoctorId: doctorId,
  };

  if (status) {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [requests, total] = await Promise.all([
    populateRequest(ReportRequest.find(filter))
      .sort({
        createdAt: -1,
        _id: -1,
      })
      .skip(skip)
      .limit(Number(limit))
      .lean(),

    ReportRequest.countDocuments(filter),
  ]);

  return {
    requests,

    pagination: {
      total,

      page: Number(page),

      limit: Number(limit),

      totalPages: Math.ceil(total / limit),
    },
  };
};

// ========================================
// 3. GET RECEIVED REPORT REQUESTS
// ========================================

export const getReceivedReportRequests = async (doctorId, filters = {}) => {
  const { status, page = 1, limit = 10 } = filters;

  const filter = {
    recipientDoctorId: doctorId,
  };

  if (status) {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [requests, total] = await Promise.all([
    populateRequest(ReportRequest.find(filter))
      .sort({
        createdAt: -1,
        _id: -1,
      })
      .skip(skip)
      .limit(Number(limit))
      .lean(),

    ReportRequest.countDocuments(filter),
  ]);

  return {
    requests,

    pagination: {
      total,

      page: Number(page),

      limit: Number(limit),

      totalPages: Math.ceil(total / limit),
    },
  };
};

// ========================================
// 4. GET INDIVIDUAL REQUEST DETAILS
// ========================================

export const getReportRequestDetails = async (doctorId, requestId) => {
  const request = await populateRequest(
    ReportRequest.findOne({
      _id: requestId,

      $or: [
        {
          requesterDoctorId: doctorId,
        },

        {
          recipientDoctorId: doctorId,
        },
      ],
    }),
  );

  if (!request) {
    throw new ApiError(404, "Report request not found");
  }

  return request;
};

// ========================================
// 5. ACCEPT NORMAL OR EMERGENCY REPORT REQUEST
// PHASES 8, 9 AND 10
// ========================================

export const acceptReportRequest = async (
  doctorId,
  requestId,
  data
) => {
  const {
    reportId,
    responseMessage = "",
  } = data;

  // 1. Verify recipient ownership

  const request = await ReportRequest.findOne({
    _id: requestId,

    recipientDoctorId: doctorId,
  });

  if (!request) {
    throw new ApiError(
      404,
      "Report request not found"
    );
  }

  // 2. Verify request status

  if (
    request.status !== STATUS.PENDING ||
    !request.isActive
  ) {
    throw new ApiError(
      409,
      "Only pending requests can be accepted"
    );
  }

  // 3. Recheck accounts and relationships

  await verifyParticipants(
    request.requesterDoctorId,

    request.recipientDoctorId,

    request.patientId
  );

  // 4. Initialize and verify selected medical report

  const report = await MedicalReport.findOne({
    _id: reportId,

    ...buildEligibleReportFilter(
      doctorId,
      request.patientId
    ),
  }).select("_id");

  if (!report) {
    throw new ApiError(
      404,
      "Eligible medical report not found"
    );
  }

  // ========================================
  // PHASE 9 - DUPLICATE REPORT VALIDATION
  // ========================================

  // 5. Check whether the report was already shared

  const alreadyShared = await ReportRequest.exists({
    requesterDoctorId:
      request.requesterDoctorId,

    reportId: report._id,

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

  // 6. Prepare grant fields only after authorization and duplicate checks
  const now = new Date();

  const updateFields =
    request.isEmergency === true
      ? {
          ...buildEmergencyGrantFields({
            request,
            approvedBy: doctorId,
            reportId: report._id,
            now,
          }),
          responseMessage,
          emergencyNotificationReadAt: null,
        }
      : {
          reportId: report._id,
          status: STATUS.AWAITING_CONSENT,
          responseMessage,
          respondedAt: now,
          consentDecidedAt: null,
          consentDecisionMessage: "",
          accessGrantedAt: null,
          consentBypassed: false,
        };

  // Atomic update: a rejected, cancelled or already granted request cannot
  // be accepted again. Legacy normal requests without the flag still work.
  const updatedRequest = await ReportRequest.findOneAndUpdate(
    {
      _id: requestId,
      recipientDoctorId: doctorId,
      status: STATUS.PENDING,
      isActive: true,
      isEmergency:
        request.isEmergency === true ? true : { $ne: true },
      consentBypassed: { $ne: true },
      accessGrantedAt: null,
      consentDecidedAt: null,
      revokedAt: null,
    },
    {
      $set: updateFields,
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  // 7. Verify successful update

  if (!updatedRequest) {
    throw new ApiError(
      409,
      "Request status has changed"
    );
  }

  await recordRequestActivity(AUDIT_ACTIONS.REPORT_REQUEST_ACCEPTED, updatedRequest, doctorId, "doctor", [updatedRequest.requesterDoctorId], false);
  if (updatedRequest.status === STATUS.EMERGENCY_GRANTED) {
    await recordRequestActivity(AUDIT_ACTIONS.EMERGENCY_GRANTED, updatedRequest, doctorId, "doctor", [updatedRequest.patientId, updatedRequest.requesterDoctorId]);
  } else if (updatedRequest.status === STATUS.AWAITING_CONSENT) {
    await recordRequestActivity(AUDIT_ACTIONS.CONSENT_REQUESTED, updatedRequest, doctorId, "doctor", [updatedRequest.patientId]);
  }

  // 8. Return updated request
  // Normal requests await consent; emergency grants are temporary.

  return populateRequest(
    ReportRequest.findById(updatedRequest._id)
  );
};

// ========================================
// 6. REJECT REPORT REQUEST
// ========================================

export const rejectReportRequest = async (
  doctorId,
  requestId,
  responseMessage,
) => {
  const request = await ReportRequest.findOne({
    _id: requestId,

    recipientDoctorId: doctorId,
  });

  if (!request) {
    throw new ApiError(404, "Report request not found");
  }

  if (request.status !== STATUS.PENDING || !request.isActive) {
    throw new ApiError(409, "Only pending requests can be rejected");
  }

  const updatedRequest = await ReportRequest.findOneAndUpdate(
    {
      _id: requestId,

      recipientDoctorId: doctorId,

      status: STATUS.PENDING,

      isActive: true,
    },

    {
      $set: {
        status: STATUS.REJECTED,

        responseMessage,

        respondedAt: new Date(),

        isActive: false,
      },
    },

    {
      returnDocument: "after",

      runValidators: true,
    },
  );

  if (!updatedRequest) {
    throw new ApiError(409, "Request status has changed");
  }

  await recordRequestActivity(AUDIT_ACTIONS.REPORT_REQUEST_REJECTED, updatedRequest, doctorId, "doctor", [updatedRequest.requesterDoctorId]);
  return populateRequest(ReportRequest.findById(updatedRequest._id));
};

// ========================================
// 7. CANCEL REPORT REQUEST
// ========================================

export const cancelReportRequest = async (doctorId, requestId) => {
  const request = await ReportRequest.findOne({
    _id: requestId,

    requesterDoctorId: doctorId,
  });

  if (!request) {
    throw new ApiError(404, "Report request not found");
  }

  const cancellableStatuses = [STATUS.PENDING, STATUS.AWAITING_CONSENT];

  if (!cancellableStatuses.includes(request.status) || !request.isActive) {
    throw new ApiError(409, "This request cannot be cancelled");
  }

  const updatedRequest = await ReportRequest.findOneAndUpdate(
    {
      _id: requestId,

      requesterDoctorId: doctorId,

      status: {
        $in: cancellableStatuses,
      },

      isActive: true,
    },

    {
      $set: {
        status: STATUS.CANCELLED,

        cancelledAt: new Date(),

        isActive: false,
      },
    },

    {
      returnDocument: "after",

      runValidators: true,
    },
  );

  if (!updatedRequest) {
    throw new ApiError(409, "Request status has changed");
  }

  await recordRequestActivity(AUDIT_ACTIONS.REPORT_REQUEST_CANCELLED, updatedRequest, doctorId, "doctor", [updatedRequest.recipientDoctorId, ...(request.status === STATUS.AWAITING_CONSENT ? [updatedRequest.patientId] : [])]);
  return populateRequest(ReportRequest.findById(updatedRequest._id));
};



// ========================================
// 8. GET ELIGIBLE MEDICAL REPORTS
// PHASE 8 + PHASE 9
// ========================================

export const getEligibleReports = async (
  doctorId,
  requestId
) => {
  // 1. Verify recipient ownership

  const request = await ReportRequest.findOne({
    _id: requestId,

    recipientDoctorId: doctorId,
  });

  if (!request) {
    throw new ApiError(
      404,
      "Report request not found"
    );
  }

  // 2. Verify request status

  if (
    request.status !== STATUS.PENDING ||
    !request.isActive
  ) {
    throw new ApiError(
      409,
      "Reports can only be selected for pending requests"
    );
  }

  // 3. Recheck accounts and relationships

  await verifyParticipants(
    request.requesterDoctorId,

    request.recipientDoctorId,

    request.patientId
  );

  // 4. Get reports already shared with Doctor A

  const previouslySharedReportIds =
    await getPreviouslySharedReportIds(
      request.requesterDoctorId,

      request.patientId
    );

  // 5. Fetch only reports that have not been shared

  const reports = await MedicalReport.find({
    ...buildEligibleReportFilter(
      doctorId,
      request.patientId
    ),

    _id: {
      $nin: previouslySharedReportIds,
    },
  })
    .select(
      "_id title reportType description createdAt updatedAt"
    )
    .sort({
      createdAt: -1,

      _id: -1,
    })
    .lean();

  // 6. Return eligible reports

  return reports;
};
