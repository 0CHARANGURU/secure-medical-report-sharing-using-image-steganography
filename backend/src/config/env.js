import dotenv from "dotenv";

dotenv.config();

const requiredVariables = [
  "MONGO_URI",
  "CLIENT_URL",
  "JWT_SECRET",
  "STEGO_API_URL",
  "INTERNAL_API_SECRET",
];

for (const variable of requiredVariables) {
  if (!process.env[variable]) {
    throw new Error(`Missing environment variable: ${variable}`);
  }
}

export const env = {
  PORT: Number(process.env.PORT || 5000),

  NODE_ENV: process.env.NODE_ENV || "development",

  MONGO_URI: process.env.MONGO_URI,

  CLIENT_URL: process.env.CLIENT_URL,

  JWT_SECRET: process.env.JWT_SECRET,

  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "1h",

  STEGO_API_URL: process.env.STEGO_API_URL,

  INTERNAL_API_SECRET: process.env.INTERNAL_API_SECRET,

  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,

  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,

  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,

  CLOUDINARY_FOLDER: process.env.CLOUDINARY_FOLDER || "medical-stego",

  SMTP_HOST: process.env.SMTP_HOST,

  SMTP_PORT: Number(process.env.SMTP_PORT || 587),

  SMTP_USER: process.env.SMTP_USER,

  SMTP_PASS: process.env.SMTP_PASS,
  PASSWORD_RESET_EXPIRY_MINUTES: Number(
    process.env.PASSWORD_RESET_EXPIRY_MINUTES || 15,
  ),

  PASSWORD_RESET_RATE_LIMIT: Number(process.env.PASSWORD_RESET_RATE_LIMIT || 5),

  PASSWORD_RESET_RATE_WINDOW_MINUTES: Number(
    process.env.PASSWORD_RESET_RATE_WINDOW_MINUTES || 15,
  ),

  EMAIL_CHANGE_EXPIRY_MINUTES: Number(
    process.env.EMAIL_CHANGE_EXPIRY_MINUTES || 30,
  ),
};
