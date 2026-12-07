import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { env } from "../config/env.js";
import { requireApprovedRelationship } from "../services/relationshipService.js";
import { validateObjectId } from "../validators/relationshipValidator.js";

// ======================================================
// 1. VERIFY ACTIVE ACCOUNT AND ALLOWED ROLE
// ======================================================

export const requireCareRole = (...allowedRoles) =>
  asyncHandler(async (req, res, next) => {
    if (!req.user?._id) {
      throw new ApiError(401, "Authentication required");
    }

    const user = await User.findOne({
      _id: req.user._id,
      isActive: true,
    }).select("_id role isActive mustChangePassword");

    if (!user) {
      throw new ApiError(401, "Account is unavailable or inactive");
    }

    if (user.mustChangePassword) {
      throw new ApiError(
        403,
        "You must change your password before continuing",
      );
    }

    if (!allowedRoles.includes(user.role)) {
      throw new ApiError(403, "You are not authorized to access this resource");
    }

    next();
  });

// ======================================================
// 2. VERIFY APPROVED DOCTOR-PATIENT RELATIONSHIP
// ======================================================

export const requireCareRelationship = (patientParam = "patientId") =>
  asyncHandler(async (req, res, next) => {
    if (!req.user?._id) {
      throw new ApiError(401, "Authentication required");
    }

    const doctorId = req.user._id;

    const patientId = req.params[patientParam];

    validateObjectId(patientId, "patient ID");

    await requireApprovedRelationship(doctorId, patientId);

    next();
  });

// ======================================================
// 3. VERIFY TRUSTED ORIGIN FOR WRITE OPERATIONS
// ======================================================

export const requireTrustedOrigin = (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  const requestOrigin = req.get("Origin");
  const trustedOrigin = new URL(env.CLIENT_URL).origin;
  if (requestOrigin !== trustedOrigin) {
    return next(new ApiError(403, "Untrusted request origin"));
  }

  return next();
};

// ======================================================
// 4. PREVENT CACHING OF PRIVATE RESPONSES
// ======================================================

export const preventPrivateCaching = (req, res, next) => {
  res.setHeader("Cache-Control", "private, no-store");
  next();
};
