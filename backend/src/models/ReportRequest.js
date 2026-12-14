import mongoose from "mongoose";

import {
  REPORT_REQUEST_STATUS,
  REPORT_REQUEST_LIMITS,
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
      minlength:
        REPORT_REQUEST_LIMITS.PURPOSE_MIN_LENGTH,
      maxlength:
        REPORT_REQUEST_LIMITS.PURPOSE_MAX_LENGTH,
    },

    status: {
      type: String,
      enum: Object.values(REPORT_REQUEST_STATUS),
      default: REPORT_REQUEST_STATUS.PENDING,
      required: true,
    },

    responseMessage: {
      type: String,
      trim: true,
      maxlength:
        REPORT_REQUEST_LIMITS.RESPONSE_MAX_LENGTH,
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

    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Prevent duplicate active requests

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
    },
    name: "unique_active_report_request",
  }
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

const ReportRequest = mongoose.model(
  "ReportRequest",
  reportRequestSchema
);

export default ReportRequest;