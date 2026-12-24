
import ApiError from "../utils/ApiError.js";
import { verifyFileHash } from "../utils/hashFile.js";
import { downloadStegoImage } from "./cloudinaryService.js";
import {
  getSharedAccessibleReport,
  validateObjectId,
} from "./accessService.js";

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

// Phase 9: only the requesting doctor with approved consent for
// the exact report can retrieve the original steganographic PNG.
export const retrieveSharedStegoImage = async ({
  actor,
  requestId,
  reportId,
}) => {
  validateObjectId(requestId, "request ID");
  validateObjectId(reportId, "report ID");

  const report = await getSharedAccessibleReport(
    actor,
    requestId,
    reportId,
    { includeStorageFields: true },
  );

  // Never accept a Cloudinary ID or hash from the browser.
  if (
    !report.cloudinaryPublicId ||
    typeof report.stegoImageHash !== "string" ||
    !/^[a-f0-9]{64}$/i.test(report.stegoImageHash) ||
    !Number.isSafeInteger(report.stegoImageSize) ||
    report.stegoImageSize <= 0
  ) {
    throw new ApiError(
      502,
      "Steganographic image storage metadata is unavailable",
    );
  }

  const buffer = await downloadStegoImage(report.cloudinaryPublicId);

  if (
    !Buffer.isBuffer(buffer) ||
    buffer.length < PNG_SIGNATURE.length ||
    !buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)
  ) {
    throw new ApiError(502, "Stored steganographic image is invalid");
  }

  if (buffer.length !== report.stegoImageSize) {
    throw new ApiError(502, "Stored steganographic image size does not match");
  }

  if (!verifyFileHash(buffer, report.stegoImageHash)) {
    throw new ApiError(
      502,
      "Stored steganographic image failed integrity verification",
    );
  }

  // Recheck the current grant after cloud access and before delivery.
  const current = await getSharedAccessibleReport(
    actor,
    requestId,
    reportId,
    { includeStorageFields: true },
  );

  if (
    current.cloudinaryPublicId !== report.cloudinaryPublicId ||
    current.stegoImageHash !== report.stegoImageHash ||
    current.stegoImageSize !== report.stegoImageSize
  ) {
    throw new ApiError(409, "Image storage changed during retrieval. Please retry.");
  }

  return {
    buffer,
    activityContext: { patientId: report.patientId, reportId: report._id, requestId },
    fileName: "stego-" + String(report._id) + ".png",
    mimeType: "image/png",
    fileSize: buffer.length,
    sha256: report.stegoImageHash.toLowerCase(),
    integrityVerified: true,
  };
};
