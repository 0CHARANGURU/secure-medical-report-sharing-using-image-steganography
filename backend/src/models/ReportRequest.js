import mongoose from "mongoose";

import {
  REPORT_REQUEST_STATUS,
  REPORT_REQUEST_LIMITS,
  REPORT_REQUEST_STATUS_VALUES,
  OPEN_REPORT_REQUEST_STATUSES
} from "../constants/reportRequestConstants.js";

const reportRequestSchema = new mongoose.Schema(
  {
    requesterDoctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    recipientDoctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    reportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MedicalReport",
      default: null,
    },

    purpose: {
      type: String,
      required: true,
      trim: true,
      minlength: REPORT_REQUEST_LIMITS.PURPOSE_MIN_LENGTH,
      maxlength: REPORT_REQUEST_LIMITS.PURPOSE_MAX_LENGTH,
    },

    status: {
      type: String,
      enum: REPORT_REQUEST_STATUS_VALUES,
      default: REPORT_REQUEST_STATUS.PENDING,
      required: true,
    },

    responseMessage: {
      type: String,
      trim: true,
      maxlength: REPORT_REQUEST_LIMITS.RESPONSE_MAX_LENGTH,
      default: "",
    },

    respondedAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    // =====================================
    // PHASE 9 - PATIENT CONSENT FIELDS
    // =====================================

    consentDecidedAt: {
      type: Date,
      default: null,
    },

    consentDecisionMessage: {
      type: String,
      trim: true,
      maxlength: REPORT_REQUEST_LIMITS.RESPONSE_MAX_LENGTH,
      default: "",
    },

    accessGrantedAt: {
      type: Date,
      default: null,
    },

    // =====================================
    // PHASE 10 - EMERGENCY ACCESS
    // =====================================

    isEmergency: {
      type: Boolean,
      default: false,
    },

    emergencyReason: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",

      required: function () {
        return this.isEmergency === true;
      },

      validate: {
        validator: function (value) {
          if (!this.isEmergency) return true;

          return (
            typeof value === "string" &&
            value.trim().length >= 20
          );
        },

        message:
          "Emergency reason must contain at least 20 characters",
      },
    },

    emergencyApprovedAt: {
      type: Date,
      default: null,
    },

    emergencyApprovedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    consentBypassed: {
      type: Boolean,
      default: false,
    },

    accessExpiresAt: {
      type: Date,
      default: null,
    },

    revokedAt: {
      type: Date,
      default: null,
    },

    revokedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    expiredAt: {
      type: Date,
      default: null,
    },

    // ==========================================
    // PHASE 10 PART B - PATIENT TRACKING
    // ==========================================

    emergencyNotificationReadAt: {
      type: Date,
      default: null,
    },

    revocationReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    emergencyCancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    flaggedForReview: {
      type: Boolean,
      default: false,
    },

    flaggedAt: {
      type: Date,
      default: null,
    },

    // =====================================

    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
  },

  {
    timestamps: true,
    versionKey: false,
  },
);


// ==========================================
// EXISTING INDEXES
// ==========================================


// Prevent duplicate ongoing report requests

reportRequestSchema.index(
  {
    requesterDoctorId: 1,
    recipientDoctorId: 1,
    patientId: 1,
  },
  {
    unique: true,

    partialFilterExpression: {
      isActive: true,

      status: {
        $in: OPEN_REPORT_REQUEST_STATUSES,
      },
    },

    name: "unique_open_report_request",
  },
);


// Prevent sharing the same medical report
// with the same requesting doctor again

reportRequestSchema.index(
  {
    requesterDoctorId: 1,
    reportId: 1,
  },
  {
    unique: true,

    partialFilterExpression: {
      reportId: {
        $type: "objectId",
      },

      accessGrantedAt: {
        $type: "date",
      },
    },

    name: "unique_shared_report_per_doctor",
  },
);


// Sent requests index

reportRequestSchema.index({
  requesterDoctorId: 1,
  status: 1,
  createdAt: -1,
});


// Received requests index

reportRequestSchema.index({
  recipientDoctorId: 1,
  status: 1,
  createdAt: -1,
});


// Patient consent index for Phase 9

reportRequestSchema.index({
  patientId: 1,
  status: 1,
  createdAt: -1,
});


// Report reference index

reportRequestSchema.index({
  reportId: 1,
});


// Phase 9 - Shared report authorization index

reportRequestSchema.index({
  requesterDoctorId: 1,
  status: 1,
  reportId: 1,
});


// ==========================================
// PHASE 10 - EMERGENCY ACCESS INDEXES
// ==========================================


// Emergency expiry query

reportRequestSchema.index({
  status: 1,
  isEmergency: 1,
  isActive: 1,
  accessExpiresAt: 1,
});


// Patient emergency activity

reportRequestSchema.index({
  patientId: 1,
  isEmergency: 1,
  createdAt: -1,
});


// ==========================================
// PHASE 10 PART B - EMERGENCY NOTIFICATION INDEX
// ==========================================

reportRequestSchema.index({
  patientId: 1,
  isEmergency: 1,
  consentBypassed: 1,
  emergencyNotificationReadAt: 1,
});


// ==========================================
// EXPORT MODEL
// ==========================================

const ReportRequest = mongoose.model(
  "ReportRequest",
  reportRequestSchema
);

export default ReportRequest;
