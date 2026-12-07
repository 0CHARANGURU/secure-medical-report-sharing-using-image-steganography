import express from "express";

import {authenticate as authMiddleware} from "../middleware/authMiddleware.js";

import {
  requireCareRole,
  preventPrivateCaching,
} from "../middleware/careRelationshipMiddleware.js";

import {
  patientSearchLimiter,
  directoryLimiter,
} from "../middleware/relationshipRateLimiter.js";

import {
  searchPatient,
  listDoctors,
} from "../controllers/directoryController.js";

const router = express.Router();

// ======================================================
// COMMON MIDDLEWARE
// ======================================================

router.use(preventPrivateCaching);

router.use(authMiddleware);

// ======================================================
// SEARCH PATIENT
// ======================================================

router.get(
  "/patients/:patientId",
  requireCareRole("doctor"),
  patientSearchLimiter,
  searchPatient,
);
// ======================================================
// GET DOCTOR DIRECTORY
// ======================================================
router.get(
  "/doctors",
  requireCareRole("doctor", "patient"),
  directoryLimiter,
  listDoctors,
);

export default router;
