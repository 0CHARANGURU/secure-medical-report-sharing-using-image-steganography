import ApiError from "../utils/ApiError.js";

const isValidEmail = (email) => {
  return (
    typeof email === "string" &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  );
};

export const validateUpdateProfile = (body, role) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(400, "Invalid profile data.");
  }

  const allowedFields = {
    admin: ["name"],

    doctor: ["name", "phone", "address"],

    patient: ["name", "phone", "address"],
  };

  const permittedFields = allowedFields[role];

  if (!permittedFields) {
    throw new ApiError(403, "Invalid user role.");
  }

  const updates = {};

  for (const key of Object.keys(body)) {
    if (!permittedFields.includes(key)) {
      throw new ApiError(400, `Field '${key}' cannot be updated.`);
    }

    if (typeof body[key] !== "string") {
      throw new ApiError(400, `Invalid value for '${key}'.`);
    }

    updates[key] = body[key].trim();
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, "No profile fields provided.");
  }

  if ("name" in updates) {
    if (updates.name.length < 2 || updates.name.length > 100) {
      throw new ApiError(400, "Name must contain 2 to 100 characters.");
    }
  }

  if ("phone" in updates) {
    if (!/^\+?[0-9]{10,15}$/.test(updates.phone)) {
      throw new ApiError(400, "Enter a valid phone number.");
    }
  }

  if ("address" in updates) {
    if (updates.address.length > 500) {
      throw new ApiError(400, "Address must not exceed 500 characters.");
    }
  }

  return updates;
};

export const validateChangeEmail = (body) => {
  const { newEmail, currentPassword } = body || {};

  if (!isValidEmail(newEmail)) {
    throw new ApiError(400, "Enter a valid new email address.");
  }

  if (
    typeof currentPassword !== "string" ||
    !currentPassword ||
    Buffer.byteLength(currentPassword, "utf8") > 72
  ) {
    throw new ApiError(400, "Enter a valid current password.");
  }

  return {
    newEmail: newEmail.trim().toLowerCase(),

    currentPassword,
  };
};

export const validateVerifyEmail = (body) => {
  const { token } = body || {};

  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    throw new ApiError(400, "Invalid email verification token.");
  }

  return { token };
};
