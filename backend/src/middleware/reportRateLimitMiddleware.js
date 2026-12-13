
import { rateLimit } from "express-rate-limit";

import { env } from "../config/env.js";

const MINUTE = 60 * 1000;

// ==========================================
// COMMON RATE LIMITER FACTORY
// ==========================================

const createReportLimiter = ({
  windowMinutes,
  limit,
  message,
}) => {
  return rateLimit({
    windowMs: windowMinutes * MINUTE,

    limit,

    standardHeaders: true,

    legacyHeaders: false,

    // Authentication must execute before
    // this middleware.

    keyGenerator: (req) => {
      return String(
        req.user._id || req.user.id
      );
    },

    handler: (_req, res) => {
      return res.status(429).json({
        success: false,

        message,
      });
    },
  });
};

// ==========================================
// REPORT UPLOAD LIMIT
// ==========================================

export const reportUploadLimiter =
  createReportLimiter({
    windowMinutes:
      env.REPORT_UPLOAD_RATE_WINDOW_MINUTES,

    limit:
      env.REPORT_UPLOAD_RATE_LIMIT,

    message:
      "Too many report upload requests. Please try again later.",
  });

// ==========================================
// REPORT LIST AND DETAILS LIMIT
// ==========================================

export const reportReadLimiter =
  createReportLimiter({
    windowMinutes:
      env.REPORT_READ_RATE_WINDOW_MINUTES,

    limit:
      env.REPORT_READ_RATE_LIMIT,

    message:
      "Too many report requests. Please try again later.",
  });

// ==========================================
// REPORT VIEW AND DOWNLOAD LIMIT
// ==========================================

export const reportDownloadLimiter =
  createReportLimiter({
    windowMinutes:
      env.REPORT_DOWNLOAD_RATE_WINDOW_MINUTES,

    limit:
      env.REPORT_DOWNLOAD_RATE_LIMIT,

    message:
      "Too many report view or download requests. Please try again later.",
  });