import jwt from "jsonwebtoken";

export const generateToken = (user) => {
    return jwt.sign(
        {
            sub: user._id.toString(),
            tokenVersion: user.tokenVersion
        },
        process.env.JWT_SECRET,
        {
            algorithm: "HS256",
            expiresIn: process.env.JWT_EXPIRES_IN,
            issuer: "medical-report-api",
            audience: "medical-report-client"
        }
    );
};