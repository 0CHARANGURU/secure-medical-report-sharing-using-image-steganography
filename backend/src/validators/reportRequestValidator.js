import {
    body,
    param,
    query,
    validationResult
} from "express-validator";

import ApiError from "../utils/ApiError.js";

import {
    REPORT_REQUEST_STATUS,
    REPORT_REQUEST_LIMITS
} from "../constants/reportRequestConstants.js";

// Create report request validation

export const createReportRequestValidator = [
  body("recipientDoctorId")
    .notEmpty()
    .withMessage("Recipient doctor is required")
    .bail()
    .isMongoId()
    .withMessage("Invalid recipient doctor ID"),

  body("patientId")
    .notEmpty()
    .withMessage("Patient is required")
    .bail()
    .isMongoId()
    .withMessage("Invalid patient ID"),

  body("purpose")
    .isString()
    .withMessage("Purpose must be a string")
    .bail()
    .trim()
    .isLength({
      min: REPORT_REQUEST_LIMITS.PURPOSE_MIN_LENGTH,
      max: REPORT_REQUEST_LIMITS.PURPOSE_MAX_LENGTH,
    })
    .withMessage(
      "Purpose must contain 10 to 1000 characters"
    ),
    body("isEmergency")
  .optional()
  .custom((value) => {
    if (typeof value !== "boolean") {
      throw new Error(
        "isEmergency must be a boolean"
      );
    }

    return true;
  }),

body("emergencyReason")
  .optional()
  .isString()
  .withMessage(
    "Emergency reason must be a string"
  )
  .bail()
  .trim()
  .isLength({
    max: 1000,
  })
  .withMessage(
    "Emergency reason cannot exceed 1000 characters"
  ),

body().custom((value) => {
  if (
    value.isEmergency === true &&
    (
      typeof value.emergencyReason !== "string" ||
      value.emergencyReason.trim().length < 20
    )
  ) {
    throw new Error(
      "Emergency justification must contain at least 20 characters"
    );
  }

  return true;
}),
];

// Request ID validation

export const reportRequestIdValidator = [
  param("requestId")
    .isMongoId()
    .withMessage("Invalid report request ID"),
];

// Accept request validation

export const acceptReportRequestValidator = [
  ...reportRequestIdValidator,

  body("reportId")
    .notEmpty()
    .withMessage("Medical report is required")
    .bail()
    .isMongoId()
    .withMessage("Invalid medical report ID"),

  body("responseMessage")
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({
      max: REPORT_REQUEST_LIMITS.RESPONSE_MAX_LENGTH,
    })
    .withMessage("Response cannot exceed 500 characters"),
];

// Reject request validation

export const rejectReportRequestValidator = [
  ...reportRequestIdValidator,

  body("responseMessage")
    .isString()
    .bail()
    .trim()
    .isLength({
      min: 3,
      max: REPORT_REQUEST_LIMITS.RESPONSE_MAX_LENGTH,
    })
    .withMessage(
      "Rejection reason must contain 3 to 500 characters"
    ),
];

// List request validation

export const listReportRequestValidator = [
  query("status")
    .optional()
    .isIn(Object.values(REPORT_REQUEST_STATUS))
    .withMessage("Invalid request status"),

  query("page")
    .optional()
    .isInt({
      min: 1,
      max: 10000,
    })
    .withMessage("Invalid page number")
    .toInt(),

  query("limit")
    .optional()
    .isInt({
      min: 1,
      max: 100,
    })
    .withMessage("Limit must be between 1 and 100")
    .toInt(),
];

// Handle report request validation errors

// ========================================
// HANDLE REPORT REQUEST VALIDATION ERRORS
// ========================================

export const validateReportRequest = (req, res, next) => {

    const errors = validationResult(req);

    if (!errors.isEmpty()) {

        return next(
            new ApiError(
                400,
                errors.array()[0].msg
            )
        );

    }

    next();

};