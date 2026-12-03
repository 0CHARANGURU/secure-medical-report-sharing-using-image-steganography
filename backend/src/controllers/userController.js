import { changeUserPassword } from "../services/passwordService.js";

import { validateChangePassword } from "../validators/authValidator.js";

import asyncHandler from "../utils/asyncHandler.js";

import {
  getUserProfile,
  updateUserProfile,
  requestEmailChange,
  verifyEmailChange,
} from "../services/userService.js";

import {
  validateUpdateProfile,
  validateChangeEmail,
  validateVerifyEmail,
} from "../validators/userValidator.js";

export const changePassword = asyncHandler(async (req, res) => {
  const {
    currentPassword,

    newPassword,
  } = validateChangePassword(req.body);

  await changeUserPassword({
    userId: req.user._id,

    currentPassword,

    newPassword,
  });

  res.clearCookie("accessToken", {
    httpOnly: true,

    secure: process.env.NODE_ENV === "production",

    sameSite: "strict",

    path: "/",
  });

  res.status(200).json({
    success: true,

    message: "Password changed successfully. Please log in again.",
  });
});

export const getProfile = asyncHandler(async (req, res) => {
  const profile = await getUserProfile(req.user._id);

  res.status(200).json({
    success: true,

    data: profile,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const updates = validateUpdateProfile(
    req.body,

    req.user.role,
  );

  const profile = await updateUserProfile(
    req.user._id,

    updates,
  );

  res.status(200).json({
    success: true,

    message: "Profile updated successfully.",

    data: profile,
  });
});

export const changeEmail = asyncHandler(async (req, res) => {
  const data = validateChangeEmail(req.body);

  await requestEmailChange({
    userId: req.user._id,

    ...data,
  });

  res.status(200).json({
    success: true,

    message: "Verification link sent to your new email address.",
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = validateVerifyEmail(req.body);

  const result = await verifyEmailChange({
    token,

    userId: req.user._id,
  });

  res.clearCookie("accessToken", {
    httpOnly: true,

    secure: process.env.NODE_ENV === "production",

    sameSite: "strict",

    path: "/",
  });

  res.status(200).json({
    success: true,

    message: "Email changed successfully. Please log in again.",

    data: result,
  });
});
