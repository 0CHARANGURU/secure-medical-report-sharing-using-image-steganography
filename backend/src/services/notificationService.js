
import Notification from "../models/Notification.js";

import {
  NOTIFICATION_TYPES,
  getNotificationContent,
} from "../constants/notificationTypes.js";

import {
  assertAllowedKeys,
  asEventId,
  asObjectId,
  assertEnum,
} from "../utils/activityValidation.js";

const allowedKeys = [
  "eventId",
  "recipientId",
  "type",
  "reportId",
  "requestId",
];

// ==========================
// CREATE NOTIFICATION
// ==========================

export async function createNotification(
  data,
  { session } = {}
) {
  assertAllowedKeys(data, allowedKeys);

  const filter = {
    eventId: asEventId(data.eventId),

    recipientId: asObjectId(
      data.recipientId,
      "recipientId",
      true
    ),

    type: assertEnum(
      data.type,
      NOTIFICATION_TYPES,
      "type"
    ),
  };

  const references = {
    reportId: asObjectId(
      data.reportId,
      "reportId"
    ),

    requestId: asObjectId(
      data.requestId,
      "requestId"
    ),
  };

  const now = new Date();

  let notification;

  try {
    notification = await Notification.findOneAndUpdate(
      filter,

      {
        $setOnInsert: {
          ...filter,
          ...references,

          readAt: null,

          createdAt: now,

          updatedAt: now,
        },
      },

      {
        upsert: true,

        returnDocument: "after",

        runValidators: true,

        setDefaultsOnInsert: false,

        timestamps: false,

        session,
      }
    );
  } catch (error) {
    // Handle a concurrent duplicate outside a transaction.

    if (
      error?.code !== 11000 ||
      session?.inTransaction()
    ) {
      throw error;
    }

    notification = await Notification.findOne(
      filter
    ).session(session ?? null);

    if (!notification) {
      throw error;
    }
  }

  // Reject accidental event-ID reuse for another resource.

  for (const key of ["reportId", "requestId"]) {
    if (
      String(notification[key] ?? "") !==
      String(references[key] ?? "")
    ) {
      throw new Error(
        "Notification event scope conflict"
      );
    }
  }

  return notification;
}

// ==========================
// SERIALIZE NOTIFICATION
// ==========================

export function serializeNotification(notification) {
  const { title, message } =
    getNotificationContent(notification.type);

  return {
    _id: String(notification._id),

    type: notification.type,

    title,

    message,

    reportId: notification.reportId
      ? String(notification.reportId)
      : null,

    requestId: notification.requestId
      ? String(notification.requestId)
      : null,

    isRead: notification.readAt != null,

    readAt: notification.readAt,

    createdAt: notification.createdAt,
  };
}
