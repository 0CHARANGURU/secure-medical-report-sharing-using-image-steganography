import { ROLES } from "../constants/roles.js";
import {
  listNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  listAuditLogs,
} from "../services/activityReadService.js";
import { allowQuery } from "../utils/activityQuery.js";

// Explicit async handling works with the existing Express error middleware.
// No client-submitted user ID or role is used for scoping.
function endpoint(handler) {
  return async (req, res, next) => {
    try {
      const data = await handler(req);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };
}

export const getNotifications = endpoint((req) =>
  listNotifications(req.activityActor, req.query));

export const getNotificationUnreadCount = endpoint((req) => {
  allowQuery(req.query, []);
  return getUnreadCount(req.activityActor);
});

export const readNotification = endpoint((req) => {
  allowQuery(req.query, []);
  return markNotificationRead(req.activityActor, req.params.id);
});

export const readAllNotifications = endpoint((req) => {
  allowQuery(req.query, []);
  return markAllNotificationsRead(req.activityActor);
});

export const getAdminAuditLogs = endpoint((req) =>
  listAuditLogs(req.activityActor, ROLES.ADMIN, req.query));

export const getPatientAuditLogs = endpoint((req) =>
  listAuditLogs(req.activityActor, ROLES.PATIENT, req.query));

export const getDoctorAuditLogs = endpoint((req) =>
  listAuditLogs(req.activityActor, ROLES.DOCTOR, req.query));
