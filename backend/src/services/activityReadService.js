import AuditLog from "../models/AuditLog.js";
import Notification from "../models/Notification.js";
import ApiError from "../utils/ApiError.js";
import { ROLES } from "../constants/roles.js";
import {
  AUDIT_ACTIONS, AUDIT_OUTCOMES, AUDIT_ACTOR_ROLES,
} from "../constants/auditActions.js";
import { NOTIFICATION_TYPES } from "../constants/notificationTypes.js";
import { serializeNotification } from "./notificationService.js";
import {
  allowQuery, objectId, enumValue, pagination, dateFilter,
} from "../utils/activityQuery.js";

function actorId(actor, requiredRole) {
  if (!actor?._id) throw new ApiError(401, "Authentication required");
  if (!Object.values(ROLES).includes(actor.role)) {
    throw new ApiError(403, "Access forbidden");
  }
  if (requiredRole && actor.role !== requiredRole) {
    throw new ApiError(403, "Access forbidden");
  }
  return objectId(actor._id, "actor ID");
}

function pageInfo(page, limit, total) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

export async function listNotifications(actor, query = {}) {
  const recipientId = actorId(actor);
  allowQuery(query, ["page", "limit", "unread", "type"]);

  const { page, limit, skip } = pagination(query);
  const filter = { recipientId };
  if (query.type !== undefined) {
    filter.type = enumValue(query.type, NOTIFICATION_TYPES, "type");
  }
  if (query.unread !== undefined) {
    if (query.unread === "true") filter.readAt = null;
    else if (query.unread === "false") filter.readAt = { $ne: null };
    else throw new ApiError(400, "Invalid unread filter");
  }

  const [rows, total] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
  ]);

  return {
    notifications: rows.map(serializeNotification),
    pagination: pageInfo(page, limit, total),
  };
}

export async function getUnreadCount(actor) {
  const recipientId = actorId(actor);
  return {
    unreadCount: await Notification.countDocuments({ recipientId, readAt: null }),
  };
}

export async function markNotificationRead(actor, notificationId) {
  const recipientId = actorId(actor);
  const _id = objectId(notificationId, "notification ID");
  const filter = { _id, recipientId };

  // Only update unread notifications; retries preserve the first read time.
  let row = await Notification.findOneAndUpdate(
    { ...filter, readAt: null },
    { $set: { readAt: new Date() } },
    { new: true, runValidators: true }
  ).lean();

  if (!row) row = await Notification.findOne(filter).lean();
  if (!row) throw new ApiError(404, "Notification not found");
  return { notification: serializeNotification(row) };
}

export async function markAllNotificationsRead(actor) {
  const recipientId = actorId(actor);
  const result = await Notification.updateMany(
    { recipientId, readAt: null },
    { $set: { readAt: new Date() } },
    { runValidators: true }
  );
  return { modifiedCount: result.modifiedCount };
}

const commonAuditKeys = [
  "page", "limit", "action", "outcome", "reportId", "requestId", "from", "to",
];

export async function listAuditLogs(actor, scope, query = {}) {
  // scope is an internal route constant, NOT req.query.scope.
  if (![ROLES.ADMIN, ROLES.PATIENT, ROLES.DOCTOR].includes(scope)) {
    throw new ApiError(403, "Access forbidden");
  }
  const id = actorId(actor, scope);
  const isAdmin = scope === ROLES.ADMIN;

  allowQuery(query, isAdmin
    ? [...commonAuditKeys, "actorId", "patientId", "actorRole"]
    : commonAuditKeys);

  const { page, limit, skip } = pagination(query);
  const filter = {};

  // Patient sees events concerning their own medical report activity.
  // Doctor sees actions they performed, not all events for a patient.
  if (scope === ROLES.PATIENT) filter.patientId = id;
  if (scope === ROLES.DOCTOR) filter.actorId = id;

  if (query.action !== undefined) {
    filter.action = enumValue(query.action, AUDIT_ACTIONS, "action");
  }
  if (query.outcome !== undefined) {
    filter.outcome = enumValue(query.outcome, AUDIT_OUTCOMES, "outcome");
  }
  for (const key of ["reportId", "requestId"]) {
    if (query[key] !== undefined) filter[key] = objectId(query[key], key);
  }
  if (isAdmin) {
    for (const key of ["actorId", "patientId"]) {
      if (query[key] !== undefined) filter[key] = objectId(query[key], key);
    }
    if (query.actorRole !== undefined) {
      filter.actorRole = enumValue(query.actorRole, AUDIT_ACTOR_ROLES, "actorRole");
    }
  }
  const dates = dateFilter(query);
  if (dates) filter.createdAt = dates;

  // Allowlisted projection. Do not populate users or reports or expose URLs.
  // For patients, omit targetUserId (not needed for report activity).
  const safeFields = "_id actorId actorRole action outcome patientId reportId requestId reasonCode createdAt";
  const projection = isAdmin ? safeFields + " targetUserId eventId" : safeFields;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter).select(projection)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);

  return { logs, pagination: pageInfo(page, limit, total) };
}
