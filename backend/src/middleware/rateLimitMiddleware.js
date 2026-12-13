import {rateLimit} from "express-rate-limit";

import { env } from "../config/env.js";

export const forgotPasswordLimiter = rateLimit({
  windowMs: env.PASSWORD_RESET_RATE_WINDOW_MINUTES * 60 * 1000,

  limit: env.PASSWORD_RESET_RATE_LIMIT,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,

    message: "Too many password reset requests. Please try again later.",
  },
});

export const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 10,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,

    message: "Too many password reset attempts.",
  },
});

export const changePasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 10,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,

    message: "Too many password change attempts.",
  },
});

export const changeEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 5,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,

    message: "Too many email change requests. Please try again later.",
  },
});

export const verifyEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 10,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,

    message: "Too many email verification attempts.",
  },
});
