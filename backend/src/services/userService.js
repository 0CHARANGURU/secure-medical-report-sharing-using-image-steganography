import User from "../models/User.js";

import Doctor from "../models/Doctor.js";

import Patient from "../models/Patient.js";

import EmailChangeToken from "../models/EmailChangeToken.js";

import ApiError from "../utils/ApiError.js";

import { env } from "../config/env.js";

import { generateSecureToken, hashToken } from "../utils/generateToken.js";

import { comparePassword } from "./passwordService.js";

import {
  sendEmailVerification,
  sendEmailChangedNotification,
} from "./emailService.js";

export const getUserProfile = async (userId) => {
  const user = await User.findOne({
    _id: userId,

    isActive: true,
  })
    .select(
      "userId name email role isActive " + "lastLogin createdAt updatedAt",
    )
    .lean();

  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  let profile = null;

  if (user.role === "doctor") {
    profile = await Doctor.findOne({
      userId: user._id,
    })
      .select(
        "specialization hospitalName " +
          "registrationNumber qualification " +
          "phone address",
      )
      .lean();
  }

  if (user.role === "patient") {
    profile = await Patient.findOne({
      userId: user._id,
    })
      .select("dateOfBirth gender bloodGroup phone address")
      .lean();
  }

  return {
    ...user,

    profile,
  };
};
export const updateUserProfile = async (userId, updates) => {
  const user = await User.findOne({
    _id: userId,

    isActive: true,
  });

  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  const userUpdates = {};

  const profileUpdates = {};

  if ("name" in updates) {
    userUpdates.name = updates.name;
  }

  if ("phone" in updates) {
    profileUpdates.phone = updates.phone;
  }

  if ("address" in updates) {
    profileUpdates.address = updates.address;
  }

  if (Object.keys(profileUpdates).length > 0) {
    let ProfileModel;

    if (user.role === "doctor") {
      ProfileModel = Doctor;
    } else if (user.role === "patient") {
      ProfileModel = Patient;
    } else {
      throw new ApiError(403, "Profile fields are not permitted.");
    }

    const updatedProfile = await ProfileModel.findOneAndUpdate(
      {
        userId: user._id,
      },

      {
        $set: profileUpdates,
      },

      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedProfile) {
      throw new ApiError(404, "Profile details not found.");
    }
  }

  if (Object.keys(userUpdates).length > 0) {
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: userId,
        isActive: true,
      },

      {
        $set: userUpdates,
      },

      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedUser) {
      throw new ApiError(409, "Account is no longer available.");
    }
  }

  return await getUserProfile(userId);
};

export const requestEmailChange = async ({
  userId,

  newEmail,

  currentPassword,
}) => {
  const user = await User.findOne({
    _id: userId,

    isActive: true,

    mustChangePassword: false,
  }).select("+passwordHash");

  if (!user) {
    throw new ApiError(403, "Account is unavailable.");
  }

  const isPasswordValid = await comparePassword(
    currentPassword,

    user.passwordHash,
  );

  if (!isPasswordValid) {
    throw new ApiError(400, "Current password is incorrect.");
  }

  if (user.email.toLowerCase() === newEmail) {
    throw new ApiError(400, "New email must differ from the current email.");
  }

  const existingUser = await User.exists({
    email: newEmail,

    _id: {
      $ne: user._id,
    },
  });

  if (existingUser) {
    throw new ApiError(409, "Email address is already registered.");
  }

  const token = generateSecureToken();

  const tokenHash = hashToken(token);

  const expiryMinutes = env.EMAIL_CHANGE_EXPIRY_MINUTES;

  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

  const verificationUrl = new URL(
    "/verify-email",

    env.CLIENT_URL,
  );

  verificationUrl.searchParams.set("token", token);

  await EmailChangeToken.findOneAndUpdate(
    {
      user: user._id,
    },

    {
      $set: {
        oldEmail: user.email,

        newEmail,

        tokenHash,

        tokenVersion: user.tokenVersion,

        expiresAt,
      },
    },

    {
      upsert: true,
      new: true,
      runValidators: true,
    },
  );

  try {
    await sendEmailVerification({
      email: newEmail,

      verificationUrl: verificationUrl.toString(),

      expiryMinutes,
    });
  } catch {
    await EmailChangeToken.deleteOne({
      user: user._id,

      tokenHash,
    });

    throw new ApiError(
      503,
      "Unable to send verification email. Please try again.",
    );
  }
};

export const verifyEmailChange = async ({ token, userId }) => {
  const tokenHash = hashToken(token);

  const emailToken = await EmailChangeToken.findOne({
    user: userId,

    tokenHash,

    expiresAt: {
      $gt: new Date(),
    },
  });

  if (!emailToken) {
    throw new ApiError(400, "Invalid or expired email verification token.");
  }

  const user = await User.findOne({
    _id: emailToken.user,

    email: emailToken.oldEmail,

    isActive: true,

    mustChangePassword: false,

    tokenVersion: emailToken.tokenVersion,
  });

  if (!user) {
    throw new ApiError(400, "Invalid or expired email change request.");
  }

  const existingUser = await User.exists({
    email: emailToken.newEmail,

    _id: {
      $ne: user._id,
    },
  });

  if (existingUser) {
    throw new ApiError(409, "Email address is already registered.");
  }

  // Consume token atomically.

  const consumedToken = await EmailChangeToken.findOneAndDelete({
    _id: emailToken._id,

    user: userId,

    tokenHash,

    expiresAt: {
      $gt: new Date(),
    },
  });

  if (!consumedToken) {
    throw new ApiError(400, "Verification token is invalid or already used.");
  }

  let updatedUser;

  try {
    updatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,

        isActive: true,

        mustChangePassword: false,

        email: consumedToken.oldEmail,

        tokenVersion: consumedToken.tokenVersion,
      },

      {
        $set: {
          email: consumedToken.newEmail,
        },

        $inc: {
          tokenVersion: 1,
        },
      },

      {
        new: true,
        runValidators: true,
      },
    );
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, "Email address is already registered.");
    }

    throw error;
  }

  if (!updatedUser) {
    throw new ApiError(
      409,
      "Account changed. Request a new email verification.",
    );
  }

  // Notify the previously registered email.

  try {
    await sendEmailChangedNotification({
      email: consumedToken.oldEmail,
    });
  } catch {
    console.error("Email change notification delivery failed.");
  }

  return {
    email: updatedUser.email,
  };
};
