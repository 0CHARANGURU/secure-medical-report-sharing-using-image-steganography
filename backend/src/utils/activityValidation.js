
import mongoose from "mongoose";

export const EVENT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Validate allowed input fields

export function assertAllowedKeys(data, allowed) {
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {
    throw new TypeError(
      "Activity input must be an object"
    );
  }

  const hasUnsupportedField = Object.keys(data).some(
    (key) => !allowed.includes(key)
  );

  if (hasUnsupportedField) {
    throw new TypeError(
      "Unsupported activity input field"
    );
  }
}

// Validate MongoDB ObjectId

export function asObjectId(
  value,
  field,
  required = false
) {
  if (value === undefined || value === null) {
    if (required) {
      throw new TypeError(`${field} is required`);
    }

    return null;
  }

  if (!mongoose.isObjectIdOrHexString(value)) {
    throw new TypeError(`Invalid ${field}`);
  }

  return value instanceof mongoose.Types.ObjectId
    ? value
    : new mongoose.Types.ObjectId(value);
}

// Validate unique event identifier

export function asEventId(value) {
  if (
    typeof value !== "string" ||
    !EVENT_ID_PATTERN.test(value)
  ) {
    throw new TypeError("Invalid eventId");
  }

  return value.toLowerCase();
}

// Validate enum values

export function assertEnum(value, values, field) {
  if (!Object.values(values).includes(value)) {
    throw new TypeError(`Invalid ${field}`);
  }

  return value;
}
