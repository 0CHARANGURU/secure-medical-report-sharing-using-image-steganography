import express from "express";

import { authenticate } from "../middleware/authMiddleware.js";

import { requireActiveUser } from "../middleware/activeUserMiddleware.js";

import { requirePasswordChanged } from "../middleware/passwordChangeMiddleware.js";

import {
  changePasswordLimiter,
  changeEmailLimiter,
  verifyEmailLimiter,
} from "../middleware/rateLimitMiddleware.js";

import {
  changePassword,
  getProfile,
  updateProfile,
  changeEmail,
  verifyEmail,
} from "../controllers/userController.js";

const router = express.Router();

// Common authentication middleware

router.use(authenticate, requireActiveUser, requirePasswordChanged);

// Get profile

router.get("/profile", getProfile);

// Update profile

router.patch("/profile", updateProfile);

// Change password - Part A

router.patch("/change-password", changePasswordLimiter, changePassword);

// Request email change

router.post("/change-email", changeEmailLimiter, changeEmail);

// Verify new email

router.post("/verify-email", verifyEmailLimiter, verifyEmail);

export default router;
