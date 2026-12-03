import jwt from "jsonwebtoken";
import { randomBytes, createHash } from "node:crypto";

export const generateToken = (user) => {
  return jwt.sign(
    {
      sub: user._id.toString(),
      tokenVersion: user.tokenVersion,
    },
    process.env.JWT_SECRET,
    {
      algorithm: "HS256",
      expiresIn: process.env.JWT_EXPIRES_IN,
      issuer: "medical-report-api",
      audience: "medical-report-client",
    },
  );
};
export const generateSecureToken = () => {
  return randomBytes(32).toString("hex");
};

export const hashToken = (token) => {
  return createHash("sha256").update(token).digest("hex");
};
