import express from "express";

import { authenticate } from "../middleware/authMiddleware.js";

import { authorize } from "../middleware/roleMiddleware.js";

import { uploadMedicalReport } from "../middleware/uploadMiddleware.js";

import {
  requireActiveReportUser,
  requireReportAccess,
} from "../middleware/reportAccessMiddleware.js";

import {
  reportUploadLimiter,
  reportReadLimiter,
  reportDownloadLimiter,
} from "../middleware/reportRateLimitMiddleware.js";

import {
  rejectUnknownReportFields,
  createReportValidator,
  reportIdValidator,
  reportListValidator,
} from "../validators/reportValidator.js";

import {
  uploadReport,
  getDoctorReports,
  getPatientReports,
  getReceivedReports,
  getReportDetails,
  viewReport,
  downloadReport,
  getStegoInfo,
  viewStegoImage,
  downloadStegoImageFile,
  
} from "../controllers/reportController.js";

const router = express.Router();

// ==========================================
// CONFIDENTIAL REPORT RESPONSES
// ==========================================

router.use((_req, res, next) => {
  res.set({
    "Cache-Control": "private, no-store, max-age=0",

    Pragma: "no-cache",

    Expires: "0",

    "X-Content-Type-Options": "nosniff",
  });

  return next();
});

// ==========================================
// GLOBAL REPORT AUTHENTICATION
// ==========================================

router.use(
  authenticate,

  authorize("doctor", "patient"),

  requireActiveReportUser,
);

// ==========================================
// UPLOAD REPORT
// POST /api/reports
// ==========================================

router.post(
  "/",

  authorize("doctor"),

  reportUploadLimiter,

  uploadMedicalReport,

  rejectUnknownReportFields,

  createReportValidator,

  uploadReport,
);

// ==========================================
// DOCTOR UPLOADED REPORTS
// GET /api/reports/mine
// ==========================================

router.get(
  "/mine",

  authorize("doctor"),

  reportReadLimiter,

  reportListValidator,

  getDoctorReports,
);

// ==========================================
// PATIENT OWN REPORTS
// GET /api/reports/patient
// ==========================================

router.get(
  "/patient",

  authorize("patient"),

  reportReadLimiter,

  reportListValidator,

  getPatientReports,
);

// ==========================================
// DOCTOR RECEIVED REPORTS
// GET /api/reports/received
// ==========================================

router.get(
  "/received",

  authorize("doctor"),

  reportReadLimiter,

  reportListValidator,

  getReceivedReports,
);

// ==========================================
// PHASE 7 PART D - STEGO IMAGE ROUTES
// ==========================================

// Get steganographic image information

router.get(
  "/:id/stego/info",

  authorize("doctor"),

  reportReadLimiter,

  reportIdValidator,

  getStegoInfo,
);

// View original steganographic PNG

router.get(
  "/:id/stego/view",

  authorize("doctor"),

  reportDownloadLimiter,

  reportIdValidator,

  viewStegoImage,
);

// Download original steganographic PNG

router.get(
  "/:id/stego/download",

  authorize("doctor"),

  reportDownloadLimiter,

  reportIdValidator,

  downloadStegoImageFile,
);


// ==========================================
// VIEW ORIGINAL REPORT
// GET /api/reports/:id/view
// ==========================================

router.get(
  "/:id/view",

  reportDownloadLimiter,

  reportIdValidator,

  requireReportAccess,

  viewReport,
);

// ==========================================
// DOWNLOAD ORIGINAL REPORT
// GET /api/reports/:id/download
// ==========================================

router.get(
  "/:id/download",

  reportDownloadLimiter,

  reportIdValidator,

  requireReportAccess,

  downloadReport,
);

// ==========================================
// REPORT DETAILS
// GET /api/reports/:id
// ==========================================

router.get("/:id",
    reportReadLimiter,reportIdValidator,requireReportAccess,getReportDetails,
);

export default router;
