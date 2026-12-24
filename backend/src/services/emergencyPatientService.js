import { recordRequestActivity } from "./activityEventService.js";
import { AUDIT_ACTIONS } from "../constants/auditActions.js";
import ReportRequest from "../models/ReportRequest.js";

import ApiError from "../utils/ApiError.js";

import {
  REPORT_REQUEST_STATUS as STATUS,
} from "../constants/reportRequestConstants.js";

import {
  getActiveActor,
  validateObjectId,
} from "./accessService.js";

import {
  hasValidEmergencyAccess,
} from "./emergencyService.js";

// ==========================================
// SAFE RESPONSE FIELDS
// ==========================================

const REQUEST_FIELDS = `
  _id
  requesterDoctorId
  recipientDoctorId
  patientId
  reportId
  purpose
  status
  isActive
  isEmergency
  emergencyReason
  responseMessage
  respondedAt
  consentBypassed
  emergencyApprovedAt
  emergencyApprovedBy
  accessGrantedAt
  accessExpiresAt
  emergencyNotificationReadAt
  cancelledAt
  emergencyCancelledBy
  revokedAt
  revokedBy
  revocationReason
  expiredAt
  flaggedForReview
  flaggedAt
  createdAt
  updatedAt
`;

const USER_FIELDS = "_id userId name role";

// ==========================================
// INTERNAL HELPERS
// ==========================================

const requirePatient = async (actor) => {
  const patient = await getActiveActor(actor);

  if (patient.role !== "patient") {
    throw new ApiError(
      403,
      "Only patients can access emergency activity"
    );
  }

  return patient;
};

const getPagination = (
  page = 1,
  limit = 10
) => {
  const currentPage = Number(page);
  const pageLimit = Number(limit);

  if (
    !Number.isSafeInteger(currentPage) ||
    currentPage < 1 ||
    currentPage > 10000 ||
    !Number.isSafeInteger(pageLimit) ||
    pageLimit < 1 ||
    pageLimit > 50
  ) {
    throw new ApiError(
      400,
      "Invalid pagination parameters"
    );
  }

  return {
    page: currentPage,

    limit: pageLimit,

    skip: (currentPage - 1) * pageLimit,
  };
};

const populateRequest = (query) => {
  return query
    .select(REQUEST_FIELDS)

    .populate(
      "requesterDoctorId",
      USER_FIELDS
    )

    .populate(
      "recipientDoctorId",
      USER_FIELDS
    )

    .lean();
};

// ==========================================
// SERIALIZE CURRENT EMERGENCY STATUS
// ==========================================

const serializeEmergencyRequest = (
  request
) => {
  const now = new Date();

  const isExpired =
    request.status === STATUS.EMERGENCY_GRANTED &&
    request.accessExpiresAt instanceof Date &&
    request.accessExpiresAt.getTime() <= now.getTime();

  return {
    ...request,

    effectiveStatus: isExpired
      ? STATUS.EXPIRED
      : request.status,

    isNotificationUnread:
      request.consentBypassed === true &&
      request.emergencyApprovedAt != null &&
      request.emergencyNotificationReadAt == null,
  };
};

// ==========================================
// 1. LIST PATIENT EMERGENCY ACTIVITY
// ==========================================

export const getEmergencyHistory = async ({
  actor,
  page = 1,
  limit = 10,
  unreadOnly = false,
}) => {
  const patient = await requirePatient(actor);

  const pagination = getPagination(
    page,
    limit
  );

  const filter = {
    patientId: patient._id,

    isEmergency: true,
  };

  if (unreadOnly) {
    filter.consentBypassed = true;

    filter.emergencyApprovedAt = {
      $type: "date",
    };

    filter.emergencyNotificationReadAt = null;
  }

  const [requests, total] = await Promise.all([
    populateRequest(
      ReportRequest.find(filter)
    )
      .sort({
        createdAt: -1,
        _id: -1,
      })

      .skip(pagination.skip)

      .limit(pagination.limit),

    ReportRequest.countDocuments(filter),
  ]);

  return {
    data: requests.map(
      serializeEmergencyRequest
    ),

    pagination: {
      page: pagination.page,

      limit: pagination.limit,

      total,

      totalPages: Math.ceil(
        total / pagination.limit
      ),
    },
  };
};

// ==========================================
// 2. GET INDIVIDUAL EMERGENCY DETAILS
// ==========================================

export const getEmergencyDetails = async ({
  actor,
  requestId,
}) => {
  const patient = await requirePatient(actor);

  validateObjectId(
    requestId,
    "request ID"
  );

  const request = await populateRequest(
    ReportRequest.findOne({
      _id: requestId,

      patientId: patient._id,

      isEmergency: true,
    })
  );

  if (!request) {
    throw new ApiError(
      404,
      "Emergency request not found"
    );
  }

  return serializeEmergencyRequest(request);
};

// ==========================================
// 3. MARK EMERGENCY NOTIFICATION AS READ
// ==========================================

export const markEmergencyNotificationRead =
  async ({
    actor,
    requestId,
  }) => {
    const patient = await requirePatient(actor);

    validateObjectId(
      requestId,
      "request ID"
    );

    // Update only an unread notification

    await ReportRequest.updateOne(
      {
        _id: requestId,

        patientId: patient._id,

        isEmergency: true,

        consentBypassed: true,

        emergencyApprovedAt: {
          $type: "date",
        },

        emergencyNotificationReadAt: null,
      },

      {
        $set: {
          emergencyNotificationReadAt: new Date(),
        },
      }
    );

    // Confirm ownership and notification existence.
    // Repeated read requests are safe.

    const request = await populateRequest(
      ReportRequest.findOne({
        _id: requestId,

        patientId: patient._id,

        isEmergency: true,

        consentBypassed: true,

        emergencyApprovedAt: {
          $type: "date",
        },
      })
    );

    if (!request) {
      throw new ApiError(
        404,
        "Emergency notification not found"
      );
    }

    return serializeEmergencyRequest(request);
  };

// ==========================================
// 4. PATIENT CANCEL OR REVOKE EMERGENCY ACCESS
// ==========================================

export const cancelEmergencyAccess = async ({
  actor,

  requestId,

  reason = "",

  flagForReview = false,
}) => {
  const patient = await requirePatient(actor);

  validateObjectId(
    requestId,
    "request ID"
  );

  if (
    typeof reason !== "string" ||
    reason.trim().length > 500
  ) {
    throw new ApiError(
      400,
      "Cancellation reason must not exceed 500 characters"
    );
  }

  if (typeof flagForReview !== "boolean") {
    throw new ApiError(
      400,
      "flagForReview must be a boolean"
    );
  }

  const request = await ReportRequest.findOne({
    _id: requestId,

    patientId: patient._id,

    isEmergency: true,
  });

  if (!request) {
    throw new ApiError(
      404,
      "Emergency request not found"
    );
  }

  const now = new Date();

  let updateFields;

  const filter = {
    _id: requestId,

    patientId: patient._id,

    isEmergency: true,

    isActive: true,

    status: request.status,
  };

  if (request.status === STATUS.PENDING) {
    // Patient cancels an emergency request
    // before Doctor B accepts it

    filter.accessGrantedAt = null;

    updateFields = {
      status: STATUS.CANCELLED,

      cancelledAt: now,

      emergencyCancelledBy: patient._id,

      isActive: false,
    };

  } else if (
    request.status === STATUS.EMERGENCY_GRANTED
  ) {
    // Patient revokes an active emergency grant

    if (
      !hasValidEmergencyAccess(
        request,
        now
      )
    ) {
      throw new ApiError(
        409,
        "Emergency access is no longer active"
      );
    }

    filter.accessExpiresAt = {
      $gt: now,
    };

    filter.revokedAt = null;

    updateFields = {
      status: STATUS.REVOKED,

      revokedAt: now,

      revokedBy: patient._id,

      isActive: false,
    };

  } else {
    throw new ApiError(
      409,
      "This emergency request cannot be cancelled"
    );
  }

  updateFields.revocationReason =
    reason.trim();

  if (flagForReview === true) {
    updateFields.flaggedForReview = true;

    updateFields.flaggedAt = now;
  }

  // Atomic cancellation or revocation

  const updatedRequest =
    await ReportRequest.findOneAndUpdate(
      filter,

      {
        $set: updateFields,
      },

      {
        returnDocument: "after",

        runValidators: true,
      }
    );

  if (!updatedRequest) {
    throw new ApiError(
      409,
      "Emergency request status has changed"
    );
  }

  await recordRequestActivity(
    updatedRequest.status === STATUS.REVOKED ? AUDIT_ACTIONS.ACCESS_REVOKED : AUDIT_ACTIONS.REPORT_REQUEST_CANCELLED,
    updatedRequest, patient._id, "patient",
    [updatedRequest.requesterDoctorId, updatedRequest.recipientDoctorId]
  );

  return getEmergencyDetails({
    actor: patient,

    requestId,
  });
};
