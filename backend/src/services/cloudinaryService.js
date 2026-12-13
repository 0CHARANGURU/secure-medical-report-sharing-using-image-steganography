import axios from "axios";

import mongoose from "mongoose";

import cloudinary from "../config/cloudinary.js";

import { env } from "../config/env.js";

import ApiError from "../utils/ApiError.js";

const MB = 1024 * 1024;

const MAX_STEGO_SIZE =
  env.MAX_STEGO_IMAGE_SIZE_MB * MB;

const RESOURCE_TYPE = "raw";

const DELIVERY_TYPE = "authenticated";

// ==========================================
// GENERATE CLOUDINARY PUBLIC ID
// ==========================================

export const generateReportPublicId = (reportId) => {
  if (!mongoose.isObjectIdOrHexString(reportId)) {
    throw new ApiError(
      400,
      "Invalid medical report ID"
    );
  }

  const folder = env.CLOUDINARY_REPORT_FOLDER
    .replace(/^\/+|\/+$/g, "");

  return `${folder}/${reportId}.png`;
};

// ==========================================
// UPLOAD STEGANOGRAPHIC IMAGE
// ==========================================

export const uploadStegoImage = async (
  buffer,
  publicId
) => {
  if (
    !Buffer.isBuffer(buffer) ||
    buffer.length === 0
  ) {
    throw new ApiError(
      400,
      "Invalid steganographic image"
    );
  }

  if (buffer.length > MAX_STEGO_SIZE) {
    throw new ApiError(
      413,
      "Steganographic image exceeds storage limit"
    );
  }

  try {
    const result = await new Promise(
      (resolve, reject) => {
        const uploadStream =
          cloudinary.uploader.upload_stream(
            {
              resource_type: RESOURCE_TYPE,

              type: DELIVERY_TYPE,

              public_id: publicId,

              overwrite: false,

              unique_filename: false,

              use_filename: false,

              timeout:
                env.CLOUDINARY_REQUEST_TIMEOUT_MS,
            },

            (error, response) => {
              if (error) {
                return reject(error);
              }

              return resolve(response);
            }
          );

        uploadStream.once("error", reject);

        uploadStream.end(buffer);
      }
    );

    if (
      !result?.asset_id ||
      result.public_id !== publicId ||
      result.resource_type !== RESOURCE_TYPE ||
      result.type !== DELIVERY_TYPE
    ) {
      throw new Error(
        "Unexpected Cloudinary upload response"
      );
    }

    return {
      publicId: result.public_id,

      assetId: result.asset_id,

      resourceType: result.resource_type,

      deliveryType: result.type,

      bytes: result.bytes,
    };
  } catch {
    throw new ApiError(
      502,
      "Unable to store encrypted medical report"
    );
  }
};

// ==========================================
// GENERATE TEMPORARY DOWNLOAD URL
// ==========================================

const generatePrivateDownloadUrl = (publicId) => {
  const expiresAt =
    Math.floor(Date.now() / 1000) +
    env.CLOUDINARY_DOWNLOAD_EXPIRY_SECONDS;

  return cloudinary.utils.private_download_url(
    publicId,

    "",

    {
      resource_type: RESOURCE_TYPE,

      type: DELIVERY_TYPE,

      expires_at: expiresAt,

      secure: true,

      attachment: false,
    }
  );
};

// ==========================================
// DOWNLOAD ORIGINAL STEGANOGRAPHIC IMAGE
// ==========================================

export const downloadStegoImage = async (
  publicId
) => {
  if (!publicId) {
    throw new ApiError(
      500,
      "Report storage identifier is missing"
    );
  }

  try {
    const downloadUrl =
      generatePrivateDownloadUrl(publicId);

    const response = await axios.get(downloadUrl, {
      responseType: "arraybuffer",

      timeout:
        env.CLOUDINARY_REQUEST_TIMEOUT_MS,

      maxContentLength: MAX_STEGO_SIZE,

      maxRedirects: 0,
    });

    const buffer = Buffer.from(response.data);

    if (
      buffer.length === 0 ||
      buffer.length > MAX_STEGO_SIZE
    ) {
      throw new Error(
        "Unexpected stored file size"
      );
    }

    return buffer;
  } catch {
    throw new ApiError(
      502,
      "Unable to retrieve encrypted medical report"
    );
  }
};

// ==========================================
// DELETE STEGANOGRAPHIC IMAGE
// ==========================================

export const deleteStegoImage = async (
  publicId
) => {
  if (!publicId) {
    return false;
  }

  try {
    const result =
      await cloudinary.uploader.destroy(
        publicId,

        {
          resource_type: RESOURCE_TYPE,

          type: DELIVERY_TYPE,

          invalidate: true,

          timeout:
            env.CLOUDINARY_REQUEST_TIMEOUT_MS,
        }
      );

    return (
      result.result === "ok" ||
      result.result === "not found"
    );
  } catch {
    return false;
  }
};