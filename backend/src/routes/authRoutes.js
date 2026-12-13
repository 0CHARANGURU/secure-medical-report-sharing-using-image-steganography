import express from "express";
import { rateLimit } from "express-rate-limit";
import {
  login,
  logout,
  getMe,
  firstLogin,
} from "../controllers/authController.js";

import { authenticate } from "../middleware/authMiddleware.js";

import { requireActiveUser } from "../middleware/activeUserMiddleware.js";

import {
  loginValidator,
  firstLoginValidator,
} from "../validators/authValidator.js";

const router = express.Router();
import {
  forgotPassword,
  resetPassword,
} from "../controllers/authController.js";

import {
  forgotPasswordLimiter,
  resetPasswordLimiter,
} from "../middleware/rateLimitMiddleware.js";

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Try again later.",
  },
});

router.post("/login", authLimiter, loginValidator, login);

router.post("/logout", authenticate, logout);

router.get("/me", authenticate, requireActiveUser, getMe);

router.post("/first-login",
  authenticate,
  requireActiveUser,
  authLimiter,
  firstLoginValidator,
  firstLogin,
);
router.post("/forgot-password",
  forgotPasswordLimiter,
  forgotPassword,
);

router.post("/reset-password",
  resetPasswordLimiter,
  resetPassword,
);
export default router;
