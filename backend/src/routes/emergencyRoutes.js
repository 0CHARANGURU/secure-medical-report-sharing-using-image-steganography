import express from "express";

import {
  authenticate,
} from "../middleware/authMiddleware.js";

import {
  authorize,
} from "../middleware/roleMiddleware.js";

import {
  ROLES,
} from "../constants/roles.js";

import {
  history,
  notifications,
  details,
  markRead,
  cancel,
} from "../controllers/emergencyController.js";

const router = express.Router();

// ==========================================
// PATIENT AUTHORIZATION
// ==========================================

router.use(
  authenticate,
  authorize(ROLES.PATIENT)
);

// ==========================================
// EMERGENCY HISTORY
// ==========================================

router.get(
  "/history",
  history
);

// ==========================================
// UNREAD NOTIFICATIONS
// ==========================================

router.get(
  "/notifications",
  notifications
);

// ==========================================
// EMERGENCY DETAILS
// ==========================================

router.get(
  "/:requestId",
  details
);

// ==========================================
// MARK NOTIFICATION AS READ
// ==========================================

router.patch(
  "/:requestId/read",
  markRead
);

// ==========================================
// CANCEL EMERGENCY ACCESS
// ==========================================

router.patch(
  "/:requestId/cancel",
  cancel
);

export default router;