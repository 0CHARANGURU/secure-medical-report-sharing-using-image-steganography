import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";

import {
    comparePassword,
    hashPassword
} from "./passwordService.js";

export const loginUser = async (
    identifier,
    password
) => {
    identifier = identifier.trim();

    const user = await User.findOne({
        $or: [
            { email: identifier.toLowerCase() },
            { userId: identifier.toUpperCase() }
        ]
    }).select("+passwordHash");

    if (!user) {
        throw new ApiError(401, "Invalid credentials");
    }

    const isPasswordValid = await comparePassword(
        password,
        user.passwordHash
    );

    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid credentials");
    }

    if (!user.isActive) {
        throw new ApiError(403, "Account is deactivated");
    }

    user.lastLogin = new Date();

    await user.save();

    return user;
};


export const changeInitialPassword = async (
    userId,
    currentPassword,
    newPassword
) => {

    const user = await User.findById(userId)
        .select("+passwordHash");

    if (!user || !user.isActive) {
        throw new ApiError(
            403,
            "Account unavailable"
        );
    }

    if (!user.mustChangePassword) {
        throw new ApiError(
            400,
            "Initial password has already been changed"
        );
    }

    const valid = await comparePassword(
        currentPassword,
        user.passwordHash
    );

    if (!valid) {
        throw new ApiError(
            401,
            "Incorrect password"
        );
    }

    if (currentPassword === newPassword) {
        throw new ApiError(
            400,
            "Choose a different password"
        );
    }

    // Hash the new password

    const passwordHash = await hashPassword(newPassword);

    // Atomically update the password

    const updatedUser = await User.findOneAndUpdate(
        {
            _id: user._id,
            isActive: true,
            mustChangePassword: true,
            tokenVersion: user.tokenVersion
        },
        {
            $set: {
                passwordHash,
                mustChangePassword: false
            },

            $inc: {
                tokenVersion: 1
            }
        },
        {
            new: true
        }
    );

    if (!updatedUser) {
        throw new ApiError(
            409,
            "Account changed. Please log in again."
        );
    }

    return updatedUser;
};


export const publicUser = (user) => ({
    _id: user._id,
    userId: user.userId,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword
});