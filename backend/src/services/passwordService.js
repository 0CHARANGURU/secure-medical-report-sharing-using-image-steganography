import { recordCommittedActivity } from "./activityEventService.js";
import { AUDIT_ACTIONS, AUDIT_OUTCOMES } from "../constants/auditActions.js";

import bcrypt from "bcryptjs";
import User from "../models/User.js";

import PasswordResetToken from "../models/PasswordResetToken.js";

import ApiError from "../utils/ApiError.js";

import { generateSecureToken, hashToken } from "../utils/generateToken.js";

import { env } from "../config/env.js";

import {
  sendPasswordResetEmail,
  sendPasswordChangedEmail,
} from "./emailService.js";

const SALT_ROUNDS = 12;

export const hashPassword = async (password) => {
  return await bcrypt.hash(password, SALT_ROUNDS);
};

export const comparePassword = async (password, passwordHash) => {
  return await bcrypt.compare(password, passwordHash);
};

export const requestPasswordReset = async (email) => {
  const user = await User.findOne({
    email,

    isActive: true,
  });

  // Do not reveal whether an account exists.

  if (!user) {
    return;
  }

  const token = generateSecureToken();

  const tokenHash = hashToken(token);

  const expiresAt = new Date(
    Date.now() + env.PASSWORD_RESET_EXPIRY_MINUTES * 60 * 1000,
  );

  await PasswordResetToken.findOneAndUpdate(
    {
      user: user._id,
    },

    {
      $set: {
        tokenHash,

        expiresAt,

        tokenVersion: user.tokenVersion,
      },
    },

    {
      upsert: true,
      new: true,
      runValidators: true,
    },
  );

  const resetUrl = new URL("/reset-password", env.CLIENT_URL);

  resetUrl.searchParams.set("token", token);

  try {
    await sendPasswordResetEmail({
      email: user.email,

      resetUrl: resetUrl.toString(),

      expiryMinutes: env.PASSWORD_RESET_EXPIRY_MINUTES,
    });
  } catch {
    await PasswordResetToken.deleteOne({
      user: user._id,

      tokenHash,
    });

    console.error("Password reset email delivery failed.");
  }
};
export const resetUserPassword = async ({ token, newPassword }) => {
  const tokenHash = hashToken(token);

  const resetToken = await PasswordResetToken.findOne({
    tokenHash,

    expiresAt: {
      $gt: new Date(),
    },
  });

  if (!resetToken) {
    throw new ApiError(
      400,

      "Invalid or expired password reset token.",
    );
  }

  const user = await User.findOne({
    _id: resetToken.user,

    isActive: true,

    tokenVersion: resetToken.tokenVersion,
  }).select("+passwordHash");

  if (!user) {
    throw new ApiError(
      400,

      "Invalid or expired password reset token.",
    );
  }

  const isSamePassword = await comparePassword(
    newPassword,

    user.passwordHash,
  );

  if (isSamePassword) {
    throw new ApiError(
      400,

      "New password must differ from the current password.",
    );
  }

  const passwordHash = await hashPassword(newPassword);

  // Atomically consume the reset token.

  const consumedToken = await PasswordResetToken.findOneAndDelete({
    _id: resetToken._id,

    tokenHash,

    tokenVersion: resetToken.tokenVersion,

    expiresAt: {
      $gt: new Date(),
    },
  });

  if (!consumedToken) {
    throw new ApiError(
      400,

      "Invalid or already used password reset token.",
    );
  }

  // Update password and invalidate old sessions.

  const updatedUser = await User.findOneAndUpdate(
    {
      _id: user._id,

      isActive: true,

      tokenVersion: resetToken.tokenVersion,
    },

    {
      $set: {
        passwordHash,

        mustChangePassword: false,
      },

      $inc: {
        tokenVersion: 1,
      },
    },

    {
      new: true,
    },
  );

  if (!updatedUser) {
    throw new ApiError(
      409,

      "Account changed. Request a new password reset.",
    );
  }

  await recordCommittedActivity({
    audit: {
      actorId: updatedUser._id, actorRole: updatedUser.role,
      action: AUDIT_ACTIONS.PASSWORD_CHANGED, outcome: AUDIT_OUTCOMES.SUCCESS,
    },
  });

  try {
    await sendPasswordChangedEmail({
      email: updatedUser.email,
    });
  } catch {
    console.error("Password change notification failed.");
  }
};

export const changeUserPassword = async ({
  userId,

  currentPassword,

  newPassword,
}) => {
  const user = await User.findOne({
    _id: userId,

    isActive: true,

    mustChangePassword: false,
  }).select("+passwordHash");

  if (!user) {
    throw new ApiError(
      403,

      "Account unavailable or initial password change required.",
    );
  }

  const isPasswordValid = await comparePassword(
    currentPassword,

    user.passwordHash,
  );

  if (!isPasswordValid) {
    throw new ApiError(
      400,

      "Current password is incorrect.",
    );
  }

  const isSamePassword = await comparePassword(
    newPassword,

    user.passwordHash,
  );

  if (isSamePassword) {
    throw new ApiError(
      400,

      "New password must differ from the current password.",
    );
  }

  const passwordHash = await hashPassword(newPassword);

  const updatedUser = await User.findOneAndUpdate(
    {
      _id: user._id,

      isActive: true,

      mustChangePassword: false,

      tokenVersion: user.tokenVersion,
    },

    {
      $set: {
        passwordHash,
      },

      $inc: {
        tokenVersion: 1,
      },
    },

    {
      new: true,
    },
  );

  if (!updatedUser) {
    throw new ApiError(
      409,

      "Account changed. Please log in again.",
    );
  }

  // Remove password reset tokens from older versions.

  await PasswordResetToken.deleteMany({
    user: updatedUser._id,

    tokenVersion: {
      $lt: updatedUser.tokenVersion,
    },
  });

  await recordCommittedActivity({
    audit: {
      actorId: updatedUser._id, actorRole: updatedUser.role,
      action: AUDIT_ACTIONS.PASSWORD_CHANGED, outcome: AUDIT_OUTCOMES.SUCCESS,
    },
  });

  try {
    await sendPasswordChangedEmail({
      email: updatedUser.email,
    });
  } catch {
    console.error("Password change notification failed.");
  }
};
