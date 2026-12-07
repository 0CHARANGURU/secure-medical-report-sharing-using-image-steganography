import { rateLimit } from "express-rate-limit";

// ======================================================
// INTERNAL HELPER
// ======================================================

const createAccountRateLimiter = ({ windowMs, limit, message }) => {
  return rateLimit({
    windowMs,

    limit,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    keyGenerator: (req) => {
      return req.user._id.toString();
    },

    handler: (req, res) => {
      return res.status(429).json({
        success: false,
        message,
      });
    },
  });
};

// ======================================================
// 1. PATIENT SEARCH LIMITER
// ======================================================

export const patientSearchLimiter = createAccountRateLimiter({
  windowMs: 15 * 60 * 1000,

  limit: 20,

  message: "Too many patient searches. Please try again later.",
});

// ======================================================
// 2. RELATIONSHIP REQUEST LIMITER
// ======================================================

export const relationshipRequestLimiter = createAccountRateLimiter({
  windowMs: 60 * 60 * 1000,

  limit: 10,

  message: "Too many relationship requests. Please try again later.",
});

// ======================================================
// 3. RELATIONSHIP ACTION LIMITER
// ======================================================

export const relationshipActionLimiter = createAccountRateLimiter({
  windowMs: 15 * 60 * 1000,

  limit: 30,

  message: "Too many relationship actions. Please try again later.",
});

// ======================================================
// 4. DIRECTORY LIMITER
// ======================================================

export const directoryLimiter = createAccountRateLimiter({
  windowMs: 15 * 60 * 1000,

  limit: 60,

  message: "Too many directory requests. Please try again later.",
});
