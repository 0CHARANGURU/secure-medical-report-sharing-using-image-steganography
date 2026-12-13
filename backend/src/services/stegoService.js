import axios from "axios";

import FormData from "form-data";

import { env } from "../config/env.js";

import ApiError from "../utils/ApiError.js";

const MB = 1024 * 1024;

const MAX_REPORT_SIZE =
  env.MAX_REPORT_SIZE_MB * MB;

const MAX_COVER_SIZE =
  env.MAX_COVER_IMAGE_SIZE_MB * MB;

const MAX_STEGO_SIZE =
  env.MAX_STEGO_IMAGE_SIZE_MB * MB;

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
// PYTHON AXIOS CLIENT
// ==========================================

const stegoClient = axios.create({
  baseURL: env.STEGO_SERVICE_URL.replace(
    /\/+$/,
    ""
  ),

  timeout: env.STEGO_REQUEST_TIMEOUT_MS,

  maxBodyLength:
    Math.max(
      MAX_REPORT_SIZE + MAX_COVER_SIZE,
      MAX_STEGO_SIZE
    ) + MB,

  maxContentLength: Math.max(
    MAX_REPORT_SIZE,
    MAX_STEGO_SIZE
  ),

  maxRedirects: 0,

  headers: {
    "X-Internal-API-Secret":
      env.INTERNAL_API_SECRET,
  },
});

// ==========================================
// PYTHON ERROR HANDLING
// ==========================================

const handleStegoError = (error) => {
  if (error instanceof ApiError) {
    return error;
  }

  if (
    error.code === "ECONNABORTED" ||
    error.code === "ETIMEDOUT"
  ) {
    return new ApiError(
      504,
      "Steganography service request timed out"
    );
  }

  if (!error.response) {
    return new ApiError(
      503,
      "Steganography service is unavailable"
    );
  }

  const status = error.response.status;

  let responseData = error.response.data;

  // Python error responses may arrive as buffers

  if (Buffer.isBuffer(responseData)) {
    try {
      responseData = JSON.parse(
        responseData.toString("utf8")
      );
    } catch {
      responseData = null;
    }
  }

  const errorCode = responseData?.code;

  // Do not expose internal authentication errors

  if (status === 401 || status === 403) {
    return new ApiError(
      502,
      "Steganography service authentication failed"
    );
  }

  if (status === 413) {
    return new ApiError(
      413,
      "File exceeds steganography service limits"
    );
  }

  if (status === 429) {
    return new ApiError(
      503,
      "Steganography service is busy"
    );
  }

  if (
    typeof errorCode === "string" &&
    /CAPACITY/i.test(errorCode)
  ) {
    return new ApiError(
      422,
      "Cover image has insufficient embedding capacity"
    );
  }

  if (
    status === 400 ||
    status === 415 ||
    status === 422
  ) {
    return new ApiError(
      422,
      "Steganography service rejected the file or report context"
    );
  }

  return new ApiError(
    502,
    "Steganography operation failed"
  );
};

// ==========================================
// SERVICE HEALTH
// ==========================================

export const checkStegoHealth = async () => {
  try {
    const response = await stegoClient.get(
      "/health",

      {
        timeout: 5000,
      }
    );

    return {
      available: true,

      statusCode: response.status,
    };
  } catch {
    return {
      available: false,
    };
  }
};

// ==========================================
// EMBED MEDICAL REPORT
// ==========================================

export const embedMedicalReport = async ({
  reportId,

  patientId,

  report,

  coverImage,
}) => {
  const form = new FormData();

  form.append(
    "report_id",
    String(reportId)
  );

  form.append(
    "patient_id",
    String(patientId)
  );

  form.append(
    "report",

    report.buffer,

    {
      filename: report.originalname,

      contentType: report.mimetype,

      knownLength: report.buffer.length,
    }
  );

  form.append(
    "cover_image",

    coverImage.buffer,

    {
      filename: "cover.png",

      contentType: "image/png",

      knownLength: coverImage.buffer.length,
    }
  );

  try {
    const response = await stegoClient.post(
      "/embed",

      form,

      {
        headers: {
          ...form.getHeaders(),

          "Content-Length": form.getLengthSync(),
        },

        responseType: "arraybuffer",

        maxContentLength: MAX_STEGO_SIZE,
      }
    );

    const buffer = Buffer.from(response.data);

    const contentType = String(
      response.headers["content-type"] || ""
    )
      .split(";")[0]
      .trim()
      .toLowerCase();

    if (
      contentType !== "image/png" ||
      buffer.length === 0 ||
      buffer.length > MAX_STEGO_SIZE ||
      !buffer.subarray(0, 8).equals(PNG_SIGNATURE)
    ) {
      throw new ApiError(
        502,
        "Invalid steganographic image received"
      );
    }

    return {
      buffer,

      size: buffer.length,

      mimeType: "image/png",
    };
  } catch (error) {
    throw handleStegoError(error);
  }
};

// ==========================================
// EXTRACT MEDICAL REPORT
// ==========================================

export const extractMedicalReport = async ({
  reportId,

  patientId,

  stegoBuffer,
}) => {
  if (
    !Buffer.isBuffer(stegoBuffer) ||
    stegoBuffer.length === 0 ||
    stegoBuffer.length > MAX_STEGO_SIZE
  ) {
    throw new ApiError(
      422,
      "Invalid steganographic image"
    );
  }

  const form = new FormData();

  form.append(
    "report_id",
    String(reportId)
  );

  form.append(
    "patient_id",
    String(patientId)
  );

  form.append(
    "stego_image",

    stegoBuffer,

    {
      filename: "stego.png",

      contentType: "image/png",

      knownLength: stegoBuffer.length,
    }
  );

  try {
    const response = await stegoClient.post(
      "/extract",

      form,

      {
        headers: {
          ...form.getHeaders(),

          "Content-Length": form.getLengthSync(),
        },

        responseType: "arraybuffer",

        maxContentLength: MAX_REPORT_SIZE,
      }
    );

    const buffer = Buffer.from(response.data);

    const mimeType = String(
      response.headers["content-type"] || ""
    )
      .split(";")[0]
      .trim()
      .toLowerCase();

    const supportedTypes = [
      "application/pdf",
      "text/plain",
    ];

    if (
      buffer.length === 0 ||
      buffer.length > MAX_REPORT_SIZE ||
      !supportedTypes.includes(mimeType)
    ) {
      throw new ApiError(
        502,
        "Invalid extracted medical report"
      );
    }

    return {
      buffer,

      size: buffer.length,

      mimeType,
    };
  } catch (error) {
    throw handleStegoError(error);
  }
};