
import dotenv from "dotenv";

dotenv.config();

// ==========================================
// REQUIRED ENVIRONMENT VARIABLES
// ==========================================

const requiredVariables = [
  "MONGO_URI",
  "CLIENT_URL",
  "JWT_SECRET",
  "STEGO_API_URL",
  "INTERNAL_API_SECRET",

  // Phase 7 — Cloudinary
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
];

for (const variable of requiredVariables) {
  if (!process.env[variable]?.trim()) {
    throw new Error(
      `Missing environment variable: ${variable}`
    );
  }
}

// ==========================================
// ENVIRONMENT VALIDATION HELPERS
// ==========================================

const positiveInteger = (name, fallback) => {
  const value = Number(process.env[name] ?? fallback);

  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(
      `Invalid environment variable: ${name}`
    );
  }

  return value;
};

// ==========================================
// ENVIRONMENT CONFIGURATION
// ==========================================

export const env = {
  // ========================================
  // SERVER CONFIGURATION
  // ========================================

  PORT: Number(process.env.PORT || 5000),

  NODE_ENV: process.env.NODE_ENV || "development",

  CLIENT_URL: process.env.CLIENT_URL,

  // ========================================
  // MONGODB CONFIGURATION
  // ========================================

  MONGO_URI: process.env.MONGO_URI,

  // ========================================
  // JWT CONFIGURATION
  // ========================================

  JWT_SECRET: process.env.JWT_SECRET,

  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "1h",

  // ========================================
  // PYTHON STEGANOGRAPHY SERVICE
  // ========================================

  STEGO_API_URL: process.env.STEGO_API_URL,

  // Compatibility with Phase 7 stegoService.js
  STEGO_SERVICE_URL: process.env.STEGO_API_URL,

  INTERNAL_API_SECRET: process.env.INTERNAL_API_SECRET,

  STEGO_REQUEST_TIMEOUT_MS: positiveInteger(
    "STEGO_REQUEST_TIMEOUT_MS",
    120000
  ),

  // ========================================
  // CLOUDINARY CONFIGURATION
  // ========================================

  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,

  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,

  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,

  // Existing Cloudinary folder
  CLOUDINARY_FOLDER:
    process.env.CLOUDINARY_FOLDER || "medical-stego",

  // Phase 7 medical report folder
  CLOUDINARY_REPORT_FOLDER:
    process.env.CLOUDINARY_REPORT_FOLDER ||
    `${process.env.CLOUDINARY_FOLDER || "medical-stego"}/reports`,

  CLOUDINARY_REQUEST_TIMEOUT_MS: positiveInteger(
    "CLOUDINARY_REQUEST_TIMEOUT_MS",
    120000
  ),

  CLOUDINARY_DOWNLOAD_EXPIRY_SECONDS: positiveInteger(
    "CLOUDINARY_DOWNLOAD_EXPIRY_SECONDS",
    60
  ),

  // ========================================
  // SMTP CONFIGURATION
  // ========================================

  SMTP_HOST: process.env.SMTP_HOST,

  SMTP_PORT: Number(process.env.SMTP_PORT || 587),

  SMTP_USER: process.env.SMTP_USER,

  SMTP_PASS: process.env.SMTP_PASS,

  // ========================================
  // PASSWORD RESET CONFIGURATION
  // ========================================

  PASSWORD_RESET_EXPIRY_MINUTES: Number(
    process.env.PASSWORD_RESET_EXPIRY_MINUTES || 15
  ),

  PASSWORD_RESET_RATE_LIMIT: Number(
    process.env.PASSWORD_RESET_RATE_LIMIT || 5
  ),

  PASSWORD_RESET_RATE_WINDOW_MINUTES: Number(
    process.env.PASSWORD_RESET_RATE_WINDOW_MINUTES || 15
  ),

  // ========================================
  // EMAIL CHANGE CONFIGURATION
  // ========================================

  EMAIL_CHANGE_EXPIRY_MINUTES: Number(
    process.env.EMAIL_CHANGE_EXPIRY_MINUTES || 30
  ),

  // ========================================
  // PHASE 7 — MEDICAL REPORT CONFIGURATION
  // ========================================

  MAX_REPORT_SIZE_MB: positiveInteger(
    "MAX_REPORT_SIZE_MB",
    5
  ),

  MAX_COVER_IMAGE_SIZE_MB: positiveInteger(
    "MAX_COVER_IMAGE_SIZE_MB",
    10
  ),

  MAX_STEGO_IMAGE_SIZE_MB: positiveInteger(
    "MAX_STEGO_IMAGE_SIZE_MB",
    30
  ),
  // ========================================
// PHASE 7 PART B - REPORT RATE LIMITING
// ========================================

REPORT_UPLOAD_RATE_LIMIT: positiveInteger(
  "REPORT_UPLOAD_RATE_LIMIT",
  10
),

REPORT_UPLOAD_RATE_WINDOW_MINUTES: positiveInteger(
  "REPORT_UPLOAD_RATE_WINDOW_MINUTES",
  15
),

REPORT_READ_RATE_LIMIT: positiveInteger(
  "REPORT_READ_RATE_LIMIT",
  60
),

REPORT_READ_RATE_WINDOW_MINUTES: positiveInteger(
  "REPORT_READ_RATE_WINDOW_MINUTES",
  15
),

REPORT_DOWNLOAD_RATE_LIMIT: positiveInteger(
  "REPORT_DOWNLOAD_RATE_LIMIT",
  20
),

REPORT_DOWNLOAD_RATE_WINDOW_MINUTES: positiveInteger(
  "REPORT_DOWNLOAD_RATE_WINDOW_MINUTES",
  15
),
};
