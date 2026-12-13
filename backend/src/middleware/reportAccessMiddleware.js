
import asyncHandler from "../utils/asyncHandler.js";

import {
  getActiveActor,
  getAccessibleReport,
} from "../services/accessService.js";

// ==========================================
// VERIFY ACTIVE REPORT USER
// ==========================================

export const requireActiveReportUser =
  asyncHandler(async (req, _res, next) => {
    const user = await getActiveActor(
      req.user
    );

    req.reportActor = user;

    return next();
  });

// ==========================================
// VERIFY MEDICAL REPORT ACCESS
// ==========================================

export const requireReportAccess =
  asyncHandler(async (req, _res, next) => {
    const report = await getAccessibleReport(
      req.reportActor || req.user,

      req.params.id
    );

    req.authorizedReport = report;

    return next();
  });