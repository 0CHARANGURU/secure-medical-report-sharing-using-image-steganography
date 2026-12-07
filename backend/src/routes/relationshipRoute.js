import express from "express";

import {authenticate as authMiddleware} from "../middleware/authMiddleware.js";

import {
  requireCareRole,
  requireTrustedOrigin,
  preventPrivateCaching,
} from "../middleware/careRelationshipMiddleware.js";

import {
  relationshipRequestLimiter,
  relationshipActionLimiter,
} from "../middleware/relationshipRateLimiter.js";

import {
  sendRequest,
  getSent,
  getReceived,
  approveRequest,
  rejectRequest,
  revokeRequest,
  listMyPatients,
  listMyDoctors,
} from "../controllers/relationshipController.js";

const router = express.Router();

// ======================================================
// COMMON MIDDLEWARE
// ======================================================

router.use(preventPrivateCaching);

router.use(authMiddleware);

router.use(requireTrustedOrigin);

// ======================================================
// DOCTOR ROUTES
// ======================================================

// Send relationship request
router.post(
  "/request",
  requireCareRole("doctor"),
  relationshipRequestLimiter,
  sendRequest,
);

// Get sent requests
router.get("/sent", requireCareRole("doctor"), getSent);

// Get associated patients
router.get("/my-patients", requireCareRole("doctor"), listMyPatients);

// ======================================================
// PATIENT ROUTES
// ======================================================

// Get received requests
router.get("/received", requireCareRole("patient"), getReceived);

// Get associated doctors
router.get("/my-doctors", requireCareRole("patient"), listMyDoctors);

// Approve relationship request
router.patch(
  "/:id/approve",
  requireCareRole("patient"),
  relationshipActionLimiter,
  approveRequest,
);

// Reject relationship request
router.patch(
  "/:id/reject",
  requireCareRole("patient"),
  relationshipActionLimiter,
  rejectRequest,
);

// Revoke approved relationship
router.patch(
  "/:id/revoke",
  requireCareRole("patient"),
  relationshipActionLimiter,
  revokeRequest,
);

export default router;
