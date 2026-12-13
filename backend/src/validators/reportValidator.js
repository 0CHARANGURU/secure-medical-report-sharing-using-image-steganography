
import {
  body,
  param,
  query,
  validationResult,
  matchedData,
} from "express-validator";

import {
  REPORT_TYPES,
} from "../models/MedicalReport.js";

import ApiError from "../utils/ApiError.js";

// ==========================================
// VALIDATION ERROR HANDLER
// ==========================================

export const handleReportValidation = (
  req,
  _res,
  next
) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return next(
      new ApiError(
        400,
        errors.array({
          onlyFirstError: true,
        })[0].msg
      )
    );
  }

  return next();
};

// ==========================================
// REJECT UNKNOWN REPORT BODY FIELDS
// ==========================================

export const rejectUnknownReportFields = (
  req,
  _res,
  next
) => {
  const allowedFields = new Set([
    "patientId",
    "title",
    "description",
    "reportType",
  ]);

  const unknownFields = Object.keys(
    req.body || {}
  ).filter(
    (field) => !allowedFields.has(field)
  );

  if (unknownFields.length > 0) {
    return next(
      new ApiError(
        400,
        "Unexpected medical report fields"
      )
    );
  }

  return next();
};

// ==========================================
// CREATE REPORT VALIDATOR
// ==========================================

export const createReportValidator = [
  body("patientId")
    .exists()
    .withMessage("Patient ID is required")
    .bail()
    .isString()
    .withMessage("Invalid patient ID")
    .bail()
    .trim()
    .isMongoId()
    .withMessage("Invalid patient ID"),

  body("title")
    .exists()
    .withMessage("Report title is required")
    .bail()
    .isString()
    .withMessage("Report title must be a string")
    .bail()
    .trim()
    .isLength({
      min: 3,
      max: 150,
    })
    .withMessage(
      "Report title must contain 3 to 150 characters"
    ),

  body("description")
    .optional()
    .isString()
    .withMessage("Description must be a string")
    .bail()
    .trim()
    .isLength({
      max: 2000,
    })
    .withMessage(
      "Description must not exceed 2000 characters"
    ),

  body("reportType")
    .optional()
    .isString()
    .withMessage("Report type must be a string")
    .bail()
    .trim()
    .isIn(REPORT_TYPES)
    .withMessage("Invalid medical report type"),

  handleReportValidation,

  (req, _res, next) => {
    req.reportData = matchedData(req, {
      locations: ["body"],
    });

    return next();
  },
];

// ==========================================
// REPORT ID VALIDATOR
// ==========================================

export const reportIdValidator = [
  param("id")
    .isMongoId()
    .withMessage("Invalid medical report ID"),

  handleReportValidation,
];

// ==========================================
// LIST QUERY FIELD VALIDATION
// ==========================================

const rejectUnknownListFields = (
  req,
  _res,
  next
) => {
  const allowedFields = new Set([
    "page",
    "limit",
    "patientId",
  ]);

  const unknownFields = Object.keys(
    req.query || {}
  ).filter(
    (field) => !allowedFields.has(field)
  );

  if (unknownFields.length > 0) {
    return next(
      new ApiError(
        400,
        "Unexpected report query parameters"
      )
    );
  }

  return next();
};

// ==========================================
// REPORT LIST VALIDATOR
// ==========================================

export const reportListValidator = [
  rejectUnknownListFields,

  query("page")
    .optional()
    .isString()
    .withMessage("Invalid page number")
    .bail()
    .isInt({
      min: 1,
      max: 10000,
    })
    .withMessage(
      "Page must be an integer between 1 and 10000"
    )
    .toInt(),

  query("limit")
    .optional()
    .isString()
    .withMessage("Invalid report limit")
    .bail()
    .isInt({
      min: 1,
      max: 50,
    })
    .withMessage(
      "Limit must be an integer between 1 and 50"
    )
    .toInt(),

  query("patientId")
    .optional()
    .isString()
    .withMessage("Invalid patient ID")
    .bail()
    .isMongoId()
    .withMessage("Invalid patient ID"),

  handleReportValidation,

  (req, _res, next) => {
    req.reportQuery = matchedData(req, {
      locations: ["query"],
    });

    return next();
  },
];