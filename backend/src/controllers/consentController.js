import { auditFileResponse } from "../services/activityEventService.js";
import { AUDIT_ACTIONS } from "../constants/auditActions.js";
import ApiError from "../utils/ApiError.js";
import {
  approveConsent,
  denyConsent,
} from "../services/consentService.js";
import {
  getPendingConsents,
  getConsentHistory,
  getConsentDetails,
  getSharedReports,
  getSharedReportDetails,
  serializeConsentRequest,
} from "../services/consentQueryService.js";
import { retrieveMedicalReport } from "../services/reportService.js";
import {
  retrieveSharedStegoImage,
} from "../services/sharedStegoService.js";

const options = (req) => ({
  actor: req.user,
  page: req.query.page,
  limit: req.query.limit,
});

export const pendingConsents = async (req, res, next) => {
  try {
    const result = await getPendingConsents(options(req));
    res.status(200).json({
      success: true,
      message: "Pending consent requests retrieved",
      ...result,
    });
  } catch (error) { next(error); }
};

export const consentHistory = async (req, res, next) => {
  try {
    const result = await getConsentHistory(options(req));
    res.status(200).json({
      success: true,
      message: "Consent history retrieved",
      ...result,
    });
  } catch (error) { next(error); }
};

export const consentDetails = async (req, res, next) => {
  try {
    const data = await getConsentDetails({
      actor: req.user,
      requestId: req.params.requestId,
    });
    res.status(200).json({
      success: true, message: "Consent request retrieved", data,
    });
  } catch (error) { next(error); }
};

export const approve = async (req, res, next) => {
  try {
    const request = await approveConsent(
      req.user, req.params.requestId, req.body.message,
    );
    res.status(200).json({
      success: true,
      message: "Patient consent approved",
      data: serializeConsentRequest(request),
    });
  } catch (error) { next(error); }
};

export const deny = async (req, res, next) => {
  try {
    const request = await denyConsent(
      req.user, req.params.requestId, req.body.message,
    );
    res.status(200).json({
      success: true,
      message: "Patient consent denied",
      data: serializeConsentRequest(request),
    });
  } catch (error) { next(error); }
};

export const sharedReports = async (req, res, next) => {
  try {
    const result = await getSharedReports(options(req));
    res.status(200).json({
      success: true,
      message: "Shared reports retrieved",
      ...result,
    });
  } catch (error) { next(error); }
};

export const sharedReportDetails = async (req, res, next) => {
  try {
    const data = await getSharedReportDetails({
      actor: req.user, requestId: req.params.requestId,
    });
    res.status(200).json({
      success: true, message: "Shared report retrieved", data,
    });
  } catch (error) { next(error); }
};

// Never render HTML, SVG, or unknown content inline.
const INLINE_TYPES = new Set([
  "application/pdf", "image/png", "image/jpeg", "text/plain",
]);

const deliverReport = async (req, res, next, preview) => {
  try {
    const result = await retrieveMedicalReport({
      actor: req.user,
      reportId: req.params.reportId,
      sharedRequestId: req.params.requestId,
    });

    if (!Buffer.isBuffer(result.buffer) ||
        result.buffer.length !== result.fileSize) {
      throw new ApiError(502, "Recovered report is invalid");
    }

    const mime = String(result.mimeType || "").toLowerCase();
    const inline = preview && INLINE_TYPES.has(mime);
    const safeFileName = String(result.fileName || "medical-report")
      .replace(/[\r\n\x00-\x1f\x7f]/g, "_")
      .split(/[\\/]/).pop() || "medical-report";

    res.attachment(safeFileName);

    if (inline) {
      res.set("Content-Disposition",
        res.get("Content-Disposition").replace(/^attachment/i, "inline"));
    }

    res.set({
      "Content-Type": inline ? mime : "application/octet-stream",
      "Content-Length": String(result.buffer.length),
      "Cache-Control": "private, no-store, max-age=0",
      "Pragma": "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
    });

    // Do not serialize plaintext or return storage fields.
    auditFileResponse(res, req.user, result.activityContext,
      preview ? AUDIT_ACTIONS.REPORT_PREVIEW : AUDIT_ACTIONS.REPORT_DOWNLOAD);
    res.status(200).end(result.buffer);
  } catch (error) { next(error); }
};

export const previewSharedReport = (req, res, next) =>
  deliverReport(req, res, next, true);

export const downloadSharedReport = (req, res, next) =>
  deliverReport(req, res, next, false);
// ========================================
// SHARED STEGANOGRAPHIC IMAGE PREVIEW
// ========================================

export const previewSharedStegoImage = async (
  req,
  res,
  next
) => {
  try {
    const result = await retrieveSharedStegoImage({
      actor: req.user,
      requestId: req.params.requestId,
      reportId: req.params.reportId,
    });

    res.set({
      "Content-Type": "image/png",

      "Content-Disposition":
        `inline; filename="${result.fileName}"`,

      "Content-Length":
        String(result.fileSize),

      "Cache-Control":
        "private, no-store, max-age=0",

      "Pragma": "no-cache",

      "X-Content-Type-Options": "nosniff",

      "X-Stego-SHA256": result.sha256,

      "X-Integrity-Verified":
        String(result.integrityVerified),
    });

    auditFileResponse(res, req.user, result.activityContext, AUDIT_ACTIONS.STEGO_PREVIEW, true);
    return res.status(200).end(result.buffer);

  } catch (error) {
    next(error);
  }
};
