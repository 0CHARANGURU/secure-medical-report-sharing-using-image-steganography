
import mongoose from "mongoose";

import {
  NOTIFICATION_TYPES,
} from "../constants/notificationTypes.js";

import {
  EVENT_ID_PATTERN,
} from "../utils/activityValidation.js";

const { Schema } = mongoose;

const notificationSchema = new Schema(
  {
    eventId: {
      type: String,
      required: true,
      immutable: true,
      lowercase: true,
      match: EVENT_ID_PATTERN,
    },

    recipientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    type: {
      type: String,
      enum: Object.values(NOTIFICATION_TYPES),
      required: true,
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

    readAt: {
      type: Date,
      default: null,
    },
  },

  {
    timestamps: true,

    strict: "throw",

    versionKey: false,
  }
);

// Duplicate notification protection

notificationSchema.index(
  {
    recipientId: 1,
    eventId: 1,
    type: 1,
  },
  {
    unique: true,
  }
);

// Notification history

notificationSchema.index({
  recipientId: 1,
  createdAt: -1,
  _id: -1,
});

// Unread notifications

notificationSchema.index({
  recipientId: 1,
  readAt: 1,
  createdAt: -1,
  _id: -1,
});

const Notification = mongoose.model(
  "Notification",
  notificationSchema
);

export default Notification;
