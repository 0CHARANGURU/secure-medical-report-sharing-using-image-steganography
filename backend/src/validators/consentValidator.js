import ApiError from "../utils/ApiError.js";
import {
  REPORT_REQUEST_LIMITS,
} from "../constants/reportRequestConstants.js";
import { validateObjectId } from "../services/accessService.js";

export const validateConsentRequestId = (req, res, next) => {
  try {
    validateObjectId(req.params.requestId, "request ID");
    next();
  } catch (error) {
    next(error);
  }
};

export const validateSharedReportIds = (req, res, next) => {
  try {
    validateObjectId(req.params.requestId, "request ID");
    validateObjectId(req.params.reportId, "report ID");
    next();
  } catch (error) {
    next(error);
  }
};

export const validateConsentDecision = (req, res, next) => {
  try {
    const body = req.body ?? {};
    if (
      typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).some((key) => key !== "message")
    ) {
      throw new ApiError(400, "Only a consent message may be submitted");
    }
    const message = Object.hasOwn(body, "message") ? body.message : "";
    if (
      typeof message !== "string" ||
      message.trim().length > REPORT_REQUEST_LIMITS.RESPONSE_MAX_LENGTH
    ) {
      throw new ApiError(400, "Invalid consent message");
    }
    req.body = { message: message.trim() };
    next();
  } catch (error) {
    next(error);
  }
};