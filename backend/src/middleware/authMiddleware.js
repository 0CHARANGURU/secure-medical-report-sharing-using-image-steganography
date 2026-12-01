import jwt from "jsonwebtoken";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

export const authenticate = asyncHandler(
    async (req, res, next) => {

        const token = req.cookies?.accessToken;

        if (!token) {
            throw new ApiError(
                401,
                "Authentication required"
            );
        }

        let decoded;

        try {
            decoded = jwt.verify(
                token,
                process.env.JWT_SECRET,
                {
                    algorithms: ["HS256"],
                    issuer: "medical-report-api",
                    audience: "medical-report-client"
                }
            );
        } catch {
            throw new ApiError(
                401,
                "Invalid or expired token"
            );
        }

        const user = await User.findById(decoded.sub);

        if (
            !user ||
            user.tokenVersion !== decoded.tokenVersion
        ) {
            throw new ApiError(
                401,
                "Session is no longer valid"
            );
        }

        req.user = user;

        next();
    }
);