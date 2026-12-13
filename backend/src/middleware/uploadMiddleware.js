import multer from "multer";

import path from "node:path";

import { TextDecoder } from "node:util";

import { env } from "../config/env.js";

import ApiError from "../utils/ApiError.js";

const MB = 1024 * 1024;

const MAX_REPORT_SIZE =
  env.MAX_REPORT_SIZE_MB * MB;

const MAX_COVER_IMAGE_SIZE =
  env.MAX_COVER_IMAGE_SIZE_MB * MB;

const PNG_SIGNATURE = Buffer.from([
  0x89,
  0x50,
  0x4e,
  0x47,
  0x0d,
  0x0a,
  0x1a,
  0x0a,
]);

// ==========================================
// MULTER CONFIGURATION
// ==========================================

const storage = multer.memoryStorage();

const upload = multer({
  storage,

  limits: {
    fileSize: Math.max(
      MAX_REPORT_SIZE,
      MAX_COVER_IMAGE_SIZE
    ),

    files: 2,

    fields: 5,

    parts: 7,

    fieldSize: 4096,

    fieldNameSize: 100,
  },

  fileFilter: (_req, file, callback) => {
    const extension = path
      .extname(file.originalname)
      .toLowerCase();

    if (file.fieldname === "report") {
      const allowed =
        (
          extension === ".pdf" &&
          file.mimetype === "application/pdf"
        ) ||
        (
          extension === ".txt" &&
          file.mimetype === "text/plain"
        );

      if (!allowed) {
        return callback(
          new ApiError(
            415,
            "Only PDF and TXT medical reports are allowed"
          )
        );
      }

      return callback(null, true);
    }

    if (file.fieldname === "cover_image") {
      if (
        extension !== ".png" ||
        file.mimetype !== "image/png"
      ) {
        return callback(
          new ApiError(
            415,
            "Cover image must be a PNG image"
          )
        );
      }

      return callback(null, true);
    }

    return callback(
      new ApiError(
        400,
        "Unexpected upload field"
      )
    );
  },
});

const reportFields = upload.fields([
  {
    name: "report",

    maxCount: 1,
  },
  {
    name: "cover_image",

    maxCount: 1,
  },
]);

// ==========================================
// FILE CONTENT VALIDATION
// ==========================================

export const validateReportFiles = (
  report,
  coverImage
) => {
  if (!report || !coverImage) {
    throw new ApiError(
      400,
      "Medical report and cover image are required"
    );
  }

  if (
    !Buffer.isBuffer(report.buffer) ||
    report.buffer.length === 0
  ) {
    throw new ApiError(
      400,
      "Medical report is empty"
    );
  }

  if (
    !Buffer.isBuffer(coverImage.buffer) ||
    coverImage.buffer.length === 0
  ) {
    throw new ApiError(
      400,
      "Cover image is empty"
    );
  }

  if (report.buffer.length > MAX_REPORT_SIZE) {
    throw new ApiError(
      413,
      `Report must not exceed ${env.MAX_REPORT_SIZE_MB} MB`
    );
  }

  if (coverImage.buffer.length > MAX_COVER_IMAGE_SIZE) {
    throw new ApiError(
      413,
      `Cover image must not exceed ${env.MAX_COVER_IMAGE_SIZE_MB} MB`
    );
  }

  const filename = path
    .basename(
      String(report.originalname || "")
        .replace(/\\/g, "/")
    )
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f]/g, "");

  if (
    !filename ||
    Buffer.byteLength(filename, "utf8") > 255
  ) {
    throw new ApiError(
      400,
      "Invalid report filename"
    );
  }

  const extension = path
    .extname(filename)
    .toLowerCase();

  let mimeType;

  // Validate PDF signature

  if (extension === ".pdf") {
    const signature = report.buffer
      .subarray(0, 5)
      .toString("ascii");

    if (signature !== "%PDF-") {
      throw new ApiError(
        415,
        "Invalid PDF file"
      );
    }

    mimeType = "application/pdf";
  }

  // Validate UTF-8 text

  else if (extension === ".txt") {
    try {
      const decoder = new TextDecoder("utf-8", {
        fatal: true,
      });

      decoder.decode(report.buffer);

      if (report.buffer.includes(0)) {
        throw new Error("Null byte found");
      }
    } catch {
      throw new ApiError(
        415,
        "Invalid UTF-8 text file"
      );
    }

    mimeType = "text/plain";
  } else {
    throw new ApiError(
      415,
      "Unsupported report format"
    );
  }

  // Validate PNG signature

  const pngHeader = coverImage.buffer.subarray(
    0,
    PNG_SIGNATURE.length
  );

  if (!pngHeader.equals(PNG_SIGNATURE)) {
    throw new ApiError(
      415,
      "Invalid PNG cover image"
    );
  }

  return {
    report: {
      ...report,

      originalname: filename,

      mimetype: mimeType,

      size: report.buffer.length,
    },

    coverImage: {
      ...coverImage,

      originalname: "cover.png",

      mimetype: "image/png",

      size: coverImage.buffer.length,
    },
  };
};

// ==========================================
// UPLOAD MIDDLEWARE
// ==========================================

export const uploadMedicalReport = (
  req,
  res,
  next
) => {
  reportFields(req, res, (error) => {
    if (error) {
      if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
          return next(
            new ApiError(
              413,
              "Uploaded file exceeds size limit"
            )
          );
        }

        return next(
          new ApiError(
            400,
            "Invalid multipart upload"
          )
        );
      }

      return next(error);
    }

    try {
      req.reportFiles = validateReportFiles(
        req.files?.report?.[0],

        req.files?.cover_image?.[0]
      );

      return next();
    } catch (validationError) {
      return next(validationError);
    }
  });
};

export default uploadMedicalReport;