import mongoose from "mongoose";

import ApiError from "../utils/ApiError.js";

import { RELATIONSHIP_STATUS_VALUES } from "../constants/relationshipStatus.js";

export const validateObjectId = (value, fieldName = "ID") => {
  if (!mongoose.isObjectIdOrHexString(value)) {
    throw new ApiError(400, `Invalid ${fieldName}`);
  }

  return value;
};

export const validateRelationshipRequest = (body = {}) => {
  const { patientId, reason = "" } = body;

  validateObjectId(patientId, "patient ID");

  if (typeof reason !== "string") {
    throw new ApiError(400, "Reason must be a string");
  }

  if (reason.trim().length > 500) {
    throw new ApiError(400, "Reason cannot exceed 500 characters");
  }

  return {
    patientId,
    reason: reason.trim(),
  };
};

export const validateRelationshipId = (id) => {
  return validateObjectId(id, "relationship ID");
};

export const validateRelationshipStatus = (status) => {
  if (status === undefined) {
    return undefined;
  }

  if (!RELATIONSHIP_STATUS_VALUES.includes(status)) {
    throw new ApiError(400, "Invalid relationship status");
  }

  return status;
};

export const validatePatientSearch = (patientCode) => {
  if (typeof patientCode !== "string" || !patientCode.trim()) {
    throw new ApiError(400, "Patient ID is required");
  }

  const normalizedCode = patientCode.trim();

  if (normalizedCode.length > 100) {
    throw new ApiError(400, "Invalid patient ID");
  }

  return normalizedCode;
};

export const validateRequestVersion = (version) => {
  if (!Number.isInteger(version) || version < 1) {
    throw new ApiError(400, "Invalid request version");
  }

  return version;
};

export const validatePagination = (query = {}) => {
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 10);

  if (!Number.isSafeInteger(page) || page < 1 || page > 10000) {
    throw new ApiError(400, "Invalid page number");
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new ApiError(400, "Limit must be between 1 and 100");
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};
