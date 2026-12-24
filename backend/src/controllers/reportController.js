import { auditFileResponse } from "../services/activityEventService.js";
import { AUDIT_ACTIONS } from "../constants/auditActions.js";
import { create as contentDisposition } from "content-disposition";

import asyncHandler from "../utils/asyncHandler.js";

import ApiError from "../utils/ApiError.js";

import {
  createMedicalReport,
  getMedicalReportById,
  getMyMedicalReports,
  retrieveMedicalReport,
  getStegoImageInfo,
  retrieveStegoImage,
} from "../services/reportService.js";

// ==========================================
// COMMON REPORT RESPONSE HEADERS
// ==========================================

const setPrivateResponseHeaders = (res) => {
  res.set({
    "Cache-Control": "private, no-store, max-age=0",

    Pragma: "no-cache",

    Expires: "0",

    "X-Content-Type-Options": "nosniff",
  });
};

// ==========================================
// UPLOAD MEDICAL REPORT
// POST /api/reports
// ==========================================

export const uploadReport = asyncHandler(async (req, res) => {
  const reportFiles = req.reportFiles;

  if (!reportFiles?.report || !reportFiles?.coverImage) {
    throw new ApiError(400, "Medical report and cover image are required");
  }

  const report = await createMedicalReport({
    actor: req.reportActor || req.user,

    data: req.reportData,

    report: reportFiles.report,

    coverImage: reportFiles.coverImage,
  });

  setPrivateResponseHeaders(res);

  return res.status(201).json({
    success: true,

    message: "Medical report uploaded successfully",

    data: report,
  });
});

// ==========================================
// GET DOCTOR UPLOADED REPORTS
// GET /api/reports/mine
// ==========================================

export const getDoctorReports = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, patientId } = req.reportQuery || {};

  const result = await getMyMedicalReports({
    actor: req.reportActor || req.user,

    page,

    limit,

    patientId,
  });

  setPrivateResponseHeaders(res);

  return res.status(200).json({
    success: true,

    message: "Medical reports retrieved successfully",

    data: result,
  });
});

// ==========================================
// GET PATIENT REPORTS
// GET /api/reports/patient
// ==========================================

export const getPatientReports = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, patientId } = req.reportQuery || {};

  if (patientId !== undefined) {
    throw new ApiError(403, "Patient filtering is not permitted");
  }

  const result = await getMyMedicalReports({
    actor: req.reportActor || req.user,

    page,

    limit,
  });

  setPrivateResponseHeaders(res);

  return res.status(200).json({
    success: true,

    message: "Patient medical reports retrieved successfully",

    data: result,
  });
});

// ==========================================
// GET RECEIVED REPORTS
// GET /api/reports/received
// ==========================================

export const getReceivedReports = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, patientId } = req.reportQuery || {};

  if (patientId !== undefined) {
    throw new ApiError(
      400,
      "Patient filtering is unavailable for received reports",
    );
  }

  setPrivateResponseHeaders(res);

  // Sharing and consent are not implemented
  // during Phase 7.

  return res.status(200).json({
    success: true,

    message: "Report sharing is not yet available",

    data: {
      featureAvailable: false,

      reports: [],

      pagination: {
        page,

        limit,

        total: 0,

        totalPages: 0,

        hasNextPage: false,

        hasPreviousPage: page > 1,
      },
    },
  });
});

// ==========================================
// GET MEDICAL REPORT DETAILS
// GET /api/reports/:id
// ==========================================

export const getReportDetails = asyncHandler(async (req, res) => {
  const report = await getMedicalReportById({
    actor: req.reportActor || req.user,

    reportId: req.params.id,
  });

  setPrivateResponseHeaders(res);

  return res.status(200).json({
    success: true,

    message: "Medical report retrieved successfully",

    data: report,
  });
});

// ==========================================
// SEND ORIGINAL REPORT BUFFER
// ==========================================

const sendReportFile = (res, report, dispositionType) => {
  const supportedMimeTypes = ["application/pdf", "text/plain"];

  if (
    !Buffer.isBuffer(report.buffer) ||
    report.buffer.length === 0 ||
    !supportedMimeTypes.includes(report.mimeType)
  ) {
    throw new ApiError(502, "Invalid recovered medical report");
  }

  const contentType =
    report.mimeType === "text/plain"
      ? "text/plain; charset=utf-8"
      : "application/pdf";

  setPrivateResponseHeaders(res);

  res.set({
    "Content-Type": contentType,

    "Content-Length": String(report.buffer.length),

    "Content-Disposition": contentDisposition(report.fileName, {
      type: dispositionType,
    }),

    "Accept-Ranges": "none",

    "X-Robots-Tag": "noindex, nofollow, noarchive",
  });

  // Avoid automatic ETag generation for
  // confidential binary responses.

  return res.status(200).end(report.buffer);
};

// ==========================================
// VIEW ORIGINAL MEDICAL REPORT
// GET /api/reports/:id/view
// ==========================================

export const viewReport = asyncHandler(async (req, res) => {
  const report = await retrieveMedicalReport({
    actor: req.reportActor || req.user,

    reportId: req.params.id,
  });

  auditFileResponse(res, req.user, report.activityContext, AUDIT_ACTIONS.REPORT_PREVIEW, false);
  return sendReportFile(
    res,

    report,

    "inline",
  );
});

// ==========================================
// DOWNLOAD ORIGINAL MEDICAL REPORT
// GET /api/reports/:id/download
// ==========================================

export const downloadReport = asyncHandler(async (req, res) => {
  const report = await retrieveMedicalReport({
    actor: req.reportActor || req.user,

    reportId: req.params.id,
  });

  auditFileResponse(res, req.user, report.activityContext, AUDIT_ACTIONS.REPORT_DOWNLOAD, false);
  return sendReportFile(
    res,

    report,

    "attachment",
  );
});


// ==========================================
// PHASE 7 PART D
// STEGANOGRAPHIC IMAGE CONTROLLERS
// ==========================================

// ==========================================
// GET STEGANOGRAPHIC IMAGE INFORMATION
// GET /api/reports/:id/stego/info
// ==========================================

export const getStegoInfo = asyncHandler(
  async (req, res) => {
    const info = await getStegoImageInfo({
      actor: req.reportActor || req.user,

      reportId: req.params.id,
    });

    setPrivateResponseHeaders(res);

    return res.status(200).json({
      success: true,

      message:
        "Steganographic image information retrieved successfully",

      data: info,
    });
  },
);

// ==========================================
// SEND VERIFIED STEGO IMAGE
// ==========================================

const sendStegoImage = (
  res,
  image,
  dispositionType,
) => {
  setPrivateResponseHeaders(res);

  res.set({
    "Content-Type": "image/png",

    "Content-Length": String(
      image.buffer.length
    ),

    "Content-Disposition":
      contentDisposition(
        image.fileName,
        {
          type: dispositionType,
        },
      ),

    "X-Content-Type-Options": "nosniff",

    "X-Stego-SHA256": image.sha256,

    "X-Integrity-Verified": "true",

    "X-Robots-Tag":
      "noindex, nofollow, noarchive",

    "Accept-Ranges": "none",
  });

  return res.status(200).end(
    image.buffer
  );
};

// ==========================================
// VIEW STEGANOGRAPHIC IMAGE
// GET /api/reports/:id/stego/view
// ==========================================

export const viewStegoImage = asyncHandler(
  async (req, res) => {
    const image = await retrieveStegoImage({
      actor: req.reportActor || req.user,

      reportId: req.params.id,
    });

    auditFileResponse(res, req.user, image.activityContext, AUDIT_ACTIONS.STEGO_PREVIEW, true);
    return sendStegoImage(
      res,
      image,
      "inline",
    );
  },
);

// ==========================================
// DOWNLOAD STEGANOGRAPHIC IMAGE
// GET /api/reports/:id/stego/download
// ==========================================

export const downloadStegoImageFile =
  asyncHandler(async (req, res) => {
    const image = await retrieveStegoImage({
      actor: req.reportActor || req.user,

      reportId: req.params.id,
    });

    auditFileResponse(res, req.user, image.activityContext, AUDIT_ACTIONS.STEGO_DOWNLOAD, true);
    return sendStegoImage(
      res,
      image,
      "attachment",
    );
  });
