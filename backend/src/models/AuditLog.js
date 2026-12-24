
import mongoose from "mongoose";

import {
  AUDIT_ACTIONS,
  AUDIT_OUTCOMES,
  AUDIT_ACTOR_ROLES,
  AUDIT_REASON_CODES,
} from "../constants/auditActions.js";

import {
  EVENT_ID_PATTERN,
} from "../utils/activityValidation.js";

const { Schema } = mongoose;

const auditLogSchema = new Schema(
  {
    eventId: {
      type: String,
      required: true,
      immutable: true,
      lowercase: true,
      match: EVENT_ID_PATTERN,
    },

    actorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      immutable: true,

      required: function () {
        return ["admin", "doctor", "patient"].includes(
          this.actorRole
        );
      },

      validate: {
        validator: function (value) {
          return (
            !["system", "anonymous"].includes(
              this.actorRole
            ) || value == null
          );
        },

        message:
          "System and anonymous events cannot have an actor ID",
      },
    },

    actorRole: {
      type: String,
      enum: Object.values(AUDIT_ACTOR_ROLES),
      required: true,
      immutable: true,
    },

    action: {
      type: String,
      enum: Object.values(AUDIT_ACTIONS),
      required: true,
      immutable: true,
    },

    outcome: {
      type: String,
      enum: Object.values(AUDIT_OUTCOMES),
      required: true,
      immutable: true,
    },

    patientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      immutable: true,
    },

    reportId: {
      type: Schema.Types.ObjectId,
      ref: "MedicalReport",
      default: null,
      immutable: true,
    },

    requestId: {
      type: Schema.Types.ObjectId,
      ref: "ReportRequest",
      default: null,
      immutable: true,
    },

    targetUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      immutable: true,
    },

    reasonCode: {
      type: String,
      enum: Object.values(AUDIT_REASON_CODES),
      default: null,
      immutable: true,
    },
  },

  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },

    strict: "throw",

    versionKey: false,
  }
);

// Unique event protection

auditLogSchema.index(
  { eventId: 1 },
  { unique: true }
);

// Admin audit history

auditLogSchema.index({
  createdAt: -1,
  _id: -1,
});

// Doctor or user activity history

auditLogSchema.index({
  actorId: 1,
  createdAt: -1,
  _id: -1,
});

// Patient activity history

auditLogSchema.index({
  patientId: 1,
  createdAt: -1,
  _id: -1,
});

// Medical report activity

auditLogSchema.index({
  reportId: 1,
  createdAt: -1,
  _id: -1,
});

// Report request activity

auditLogSchema.index({
  requestId: 1,
  createdAt: -1,
  _id: -1,
});

// Action filtering

auditLogSchema.index({
  action: 1,
  createdAt: -1,
  _id: -1,
});

const AuditLog = mongoose.model(
  "AuditLog",
  auditLogSchema
);

export default AuditLog;
