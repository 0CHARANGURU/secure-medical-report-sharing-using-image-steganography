import { Router } from "express";
import { authenticate } from "../middleware/authMiddleware.js";
import { requireActiveUser } from "../middleware/activeUserMiddleware.js";
import { requirePasswordChanged } from "../middleware/passwordChangeMiddleware.js";
import { requireActivityActor } from "../middleware/activityAccessMiddleware.js";
import {
  getNotifications,
  getNotificationUnreadCount,
  readNotification,
  readAllNotifications,
} from "../controllers/activityController.js";

const router = Router();
router.use(authenticate, requireActiveUser, requirePasswordChanged, requireActivityActor);

router.get("/", getNotifications);
router.get("/unread-count", getNotificationUnreadCount);
router.patch("/read-all", readAllNotifications);
router.patch("/:id/read", readNotification);

export default router;
