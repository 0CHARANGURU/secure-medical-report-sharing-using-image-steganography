import mongoose from "mongoose";
import ApiError from "../utils/ApiError.js";

export const validateAccessGrantQuery = (req, res, next) => {
  try {
    const query = req.query;
    const allowed = ["page", "limit"];
    if (Object.keys(query).some((key) => !allowed.includes(key))) {
      throw new ApiError(400, "Invalid access grant query parameters");
    }
    for (const [key, maximum] of [["page", 100000], ["limit", 100]]) {
      const value = query[key];
      if (value !== undefined &&
          (typeof value !== "string" || !/^[1-9][0-9]*$/.test(value) ||
           !Number.isSafeInteger(Number(value)) || Number(value) > maximum)) {
        throw new ApiError(400, `Invalid ${key}`);
      }
    }
    next();
  } catch (error) { next(error); }
};

export const validateRevocationRequest = (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.requestId)) {
      throw new ApiError(400, "Invalid request ID");
    }
    const body = req.body === undefined ? {} : req.body;
    if (!body || typeof body !== "object" || Array.isArray(body) ||
        Object.keys(body).some((key) => key !== "reason")) {
      throw new ApiError(400, "Only a revocation reason may be submitted");
    }
    const reason = Object.hasOwn(body, "reason") ? body.reason : "";
    if (typeof reason !== "string" || reason.trim().length > 500) {
      throw new ApiError(400, "Invalid revocation reason (maximum 500 characters)");
    }
    req.body = { reason: reason.trim() };
    next();
  } catch (error) { next(error); }
};