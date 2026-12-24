import mongoose from "mongoose";
import ApiError from "./ApiError.js";

export function allowQuery(query, keys) {
  for (const [key, value] of Object.entries(query)) {
    if (!keys.includes(key) || typeof value !== "string") {
      throw new ApiError(400, "Invalid query parameter");
    }
  }
}

export function objectId(value, field = "ID") {
  if (!mongoose.isObjectIdOrHexString(value)) {
    throw new ApiError(400, "Invalid " + field);
  }
  return new mongoose.Types.ObjectId(value);
}

export function enumValue(value, values, field) {
  if (!Object.values(values).includes(value)) {
    throw new ApiError(400, "Invalid " + field);
  }
  return value;
}

function positiveInteger(raw, fallback, max, field) {
  if (raw === undefined) return fallback;
  if (typeof raw !== "string" || !/^[1-9][0-9]*$/.test(raw)) {
    throw new ApiError(400, "Invalid " + field);
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value > max) {
    throw new ApiError(400, "Invalid " + field);
  }
  return value;
}

export function pagination(query) {
  const page = positiveInteger(query.page, 1, 500, "page");
  const limit = positiveInteger(query.limit, 20, 100, "limit");
  return { page, limit, skip: (page - 1) * limit };
}

function utcDay(value, field) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError(400, "Invalid " + field + " date (use YYYY-MM-DD)");
  }
  const date = new Date(value + "T00:00:00.000Z");
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new ApiError(400, "Invalid " + field + " date");
  }
  return date;
}

export function dateFilter(query) {
  const from = query.from === undefined ? null : utcDay(query.from, "from");
  const to = query.to === undefined ? null : utcDay(query.to, "to");
  if (from && to && from > to) {
    throw new ApiError(400, "from must be on or before to");
  }
  if (!from && !to) return null;
  const range = {};
  if (from) range.$gte = from;
  if (to) range.$lt = new Date(to.getTime() + 86400000);
  return range;
}
