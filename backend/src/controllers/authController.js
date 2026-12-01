import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import { generateToken } from "../utils/generateToken.js";

import {
    loginUser,
    changeInitialPassword,
    publicUser
} from "../services/authService.js";

const cookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/"
});

const sendAuthResponse = (res, user, message) => {

    const token = generateToken(user);

    res.cookie("accessToken", token, {
        ...cookieOptions(),
        maxAge: Number(process.env.COOKIE_MAX_AGE)
    });

    res.status(200).json({
        success: true,
        message,
        user: publicUser(user)
    });
};

export const login = asyncHandler(
    async (req, res) => {

        const { identifier, password } = req.body;

        const user = await loginUser(
            identifier,
            password
        );

        sendAuthResponse(
            res,
            user,
            "Login successful"
        );
    }
);

export const logout = asyncHandler(
    async (req, res) => {

        await User.findByIdAndUpdate(
            req.user._id,
            {
                $inc: { tokenVersion: 1 }
            }
        );

        res.clearCookie(
            "accessToken",
            cookieOptions()
        );

        res.status(200).json({
            success: true,
            message: "Logout successful"
        });
    }
);

export const getMe = asyncHandler(
    async (req, res) => {

        res.status(200).json({
            success: true,
            user: publicUser(req.user)
        });
    }
);

export const firstLogin = asyncHandler(
    async (req, res) => {

        const {
            currentPassword,
            newPassword
        } = req.body;

        const user = await changeInitialPassword(
            req.user._id,
            currentPassword,
            newPassword
        );

        sendAuthResponse(
            res,
            user,
            "Password changed successfully"
        );
    }
);