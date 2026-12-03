import { body, validationResult } from "express-validator";
import ApiError from "../utils/ApiError.js";

const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return next(new ApiError(400, errors.array()[0].msg));
  }

  next();
};

const validPasswordSize = (value) => Buffer.byteLength(value, "utf8") <= 72;

export const loginValidator = [
  body("identifier")
    .isString()
    .bail()
    .trim()
    .isLength({ min: 1, max: 254 })
    .withMessage("Enter a valid user ID or email"),

  body("password")
    .isString()
    .bail()
    .notEmpty()
    .custom(validPasswordSize)
    .withMessage("Invalid password"),

  validate,
];

export const firstLoginValidator = [
  body("currentPassword")
    .isString()
    .bail()
    .notEmpty()
    .custom(validPasswordSize),

  body("newPassword")
    .isString()
    .bail()
    .isLength({ min: 12 })
    .withMessage("Use at least 12 characters")
    .custom(validPasswordSize)
    .withMessage("Password must not exceed 72 bytes"),

  validate,
];
const validateNewPasswordValue = (password) => {
  if (typeof password !== "string") {
    throw new ApiError(400, "New password is required.");
  }

  if (password.length < 12) {
    throw new ApiError(400, "Password must contain at least 12 characters.");
  }

  if (Buffer.byteLength(password, "utf8") > 72) {
    throw new ApiError(400, "Password must not exceed 72 bytes.");
  }
};

export const validateForgotPassword = (body) => {
  const { email } = body || {};

  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    throw new ApiError(400, "Enter a valid email address.");
  }

  return {
    email: email.trim().toLowerCase(),
  };
};

export const validateResetPassword = (body) => {
  const { token, newPassword } = body || {};

  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    throw new ApiError(400, "Invalid password reset token.");
  }

  validateNewPasswordValue(newPassword);

  return {
    token,
    newPassword,
  };
};

export const validateChangePassword = (body) => {
  const { currentPassword, newPassword } = body || {};

  if (
    typeof currentPassword !== "string" ||
    !currentPassword ||
    Buffer.byteLength(currentPassword, "utf8") > 72
  ) {
    throw new ApiError(400, "Enter a valid current password.");
  }

  validateNewPasswordValue(newPassword);

  if (currentPassword === newPassword) {
    throw new ApiError(
      400,
      "New password must differ from the current password.",
    );
  }

  return {
    currentPassword,
    newPassword,
  };
};
