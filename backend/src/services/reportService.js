import { recordCommittedActivity } from "./activityEventService.js";
import { AUDIT_ACTIONS, AUDIT_OUTCOMES } from "../constants/auditActions.js";
import { NOTIFICATION_TYPES } from "../constants/notificationTypes.js";
import mongoose from "mongoose";

import MedicalReport, {
  REPORT_TYPES,
  REPORT_STATUS,
} from "../models/MedicalReport.js";

import ApiError from "../utils/ApiError.js";

import { generateFileHash, verifyFileHash } from "../utils/hashFile.js";

import {
  generateReportPublicId,
  uploadStegoImage,
  downloadStegoImage,
  deleteStegoImage,
} from "./cloudinaryService.js";

import { embedMedicalReport, extractMedicalReport } from "./stegoService.js";

import {
  assertCanUploadReport,
  getActiveActor,
  buildReportAccessFilter,
  getAccessibleReport,
  validateObjectId,
  getSharedAccessibleReport,
} from "./accessService.js";

import { validateReportFiles } from "../middleware/uploadMiddleware.js";

// ==========================================
// SAFE REPORT RESPONSE
// ==========================================

export const serializeMedicalReport = (report) => {
  return {
    _id: report._id,

    doctorId: report.doctorId,

    patientId: report.patientId,

    title: report.title,

    description: report.description,

    reportType: report.reportType,

    originalFileName: report.originalFileName,

    mimeType: report.mimeType,

    fileSize: report.fileSize,

    status: report.status,

    createdAt: report.createdAt,

    updatedAt: report.updatedAt,
  };
};

// ==========================================
// VALIDATE REPORT METADATA
// ==========================================

const normalizeReportMetadata = (data = {}) => {
  const {
    patientId,

    title,

    description = "",

    reportType = "other",
  } = data;

  validateObjectId(
    patientId,

    "patient ID",
  );

  if (
    typeof title !== "string" ||
    title.trim().length < 3 ||
    title.trim().length > 150
  ) {
    throw new ApiError(400, "Report title must contain 3 to 150 characters");
  }

  if (typeof description !== "string" || description.length > 2000) {
    throw new ApiError(
      400,
      "Report description must not exceed 2000 characters",
    );
  }

  if (!REPORT_TYPES.includes(reportType)) {
    throw new ApiError(400, "Invalid medical report type");
  }

  return {
    patientId,

    title: title.trim(),

    description: description.trim(),

    reportType,
  };
};

// ==========================================
// CREATE MEDICAL REPORT
// ==========================================

export const createMedicalReport = async ({
  actor,

  data,

  report,

  coverImage,
}) => {
  // 1. Validate report metadata

  const metadata = normalizeReportMetadata(data);

  // 2. Verify doctor-patient permission

  const { doctorId, patientId } = await assertCanUploadReport(
    actor,

    metadata.patientId,
  );

  // 3. Validate report and cover image

  const files = validateReportFiles(
    report,

    coverImage,
  );

  const reportFile = files.report;

  const coverFile = files.coverImage;

  // 4. Generate report ID

  const reportId = new mongoose.Types.ObjectId();

  // 5. Generate Cloudinary identifier

  const publicId = generateReportPublicId(reportId);

  // 6. Generate original report hash

  const originalFileHash = generateFileHash(reportFile.buffer);

  // 7. Create processing record

  const reportDocument = await MedicalReport.create({
    _id: reportId,

    doctorId,

    patientId,

    title: metadata.title,

    description: metadata.description,

    reportType: metadata.reportType,

    originalFileName: reportFile.originalname,

    mimeType: reportFile.mimetype,

    fileSize: reportFile.buffer.length,

    originalFileHash,

    cloudinaryPublicId: publicId,

    status: REPORT_STATUS.PROCESSING,
  });

  let uploadAttempted = false;

  try {
    // 8. Encrypt and embed the report

    const stegoResult = await embedMedicalReport({
      reportId,

      patientId,

      report: reportFile,

      coverImage: coverFile,
    });

    // 9. Generate steganographic image hash

    const stegoImageHash = generateFileHash(stegoResult.buffer);

    // 10. Upload image to Cloudinary

    uploadAttempted = true;

    const cloudinaryResult = await uploadStegoImage(
      stegoResult.buffer,

      publicId,
    );

    // 11. Verify actual stored image bytes

    const storedBuffer = await downloadStegoImage(publicId);

    if (
      !verifyFileHash(
        storedBuffer,

        stegoImageHash,
      )
    ) {
      throw new ApiError(
        502,
        "Stored steganographic image failed integrity verification",
      );
    }

    // 12. Confirm that the stored report is recoverable

    const verification = await extractMedicalReport({
      reportId,

      patientId,

      stegoBuffer: storedBuffer,
    });

    if (
      verification.mimeType !== reportFile.mimetype ||
      verification.size !== reportFile.buffer.length ||
      !verifyFileHash(
        verification.buffer,

        originalFileHash,
      )
    ) {
      throw new ApiError(
        502,
        "Stored medical report failed recovery verification",
      );
    }

    // 13. Recheck upload permission

    await assertCanUploadReport(
      actor,

      patientId,
    );

    // 14. Finalize report

    reportDocument.stegoImageHash = stegoImageHash;

    reportDocument.stegoImageSize = storedBuffer.length;

    reportDocument.cloudinaryAssetId = cloudinaryResult.assetId;

    reportDocument.status = REPORT_STATUS.ACTIVE;

    await reportDocument.save();

    await recordCommittedActivity({
      audit: {
        actorId: reportDocument.doctorId, actorRole: "doctor",
        action: AUDIT_ACTIONS.REPORT_UPLOADED, outcome: AUDIT_OUTCOMES.SUCCESS,
        patientId: reportDocument.patientId, reportId: reportDocument._id,
      },
      notifications: [{
        recipientId: reportDocument.patientId, type: NOTIFICATION_TYPES.REPORT_UPLOADED, email: true,
      }],
    });
    return serializeMedicalReport(reportDocument);
  } catch (error) {
    // 15. Resolve failed or uncertain uploads

    let storedState;

    try {
      storedState = await MedicalReport.findById(reportId)
        .select("status")
        .lean();
    } catch {
      // Database state cannot be confirmed.
      // Preserve the asset for reconciliation.

      console.error(`[Report] Reconciliation required: ${reportId}`);

      throw new ApiError(
        503,
        "Medical report completion could not be confirmed",
      );
    }

    // Do not delete a successfully committed asset

    if (storedState?.status === REPORT_STATUS.ACTIVE) {
      const committedReport = await MedicalReport.findById(reportId);

      if (committedReport) {
        await recordCommittedActivity({
          audit: {
            actorId: committedReport.doctorId, actorRole: "doctor",
            action: AUDIT_ACTIONS.REPORT_UPLOADED, outcome: AUDIT_OUTCOMES.SUCCESS,
            patientId: committedReport.patientId, reportId: committedReport._id,
          },
          notifications: [{
            recipientId: committedReport.patientId,
            type: NOTIFICATION_TYPES.REPORT_UPLOADED, email: true,
          }],
        });
        return serializeMedicalReport(committedReport);
      }

      throw new ApiError(503, "Report completion could not be confirmed");
    }

    // Mark the operation as failed first

    try {
      await MedicalReport.updateOne(
        {
          _id: reportId,

          status: REPORT_STATUS.PROCESSING,
        },

        {
          $set: {
            status: REPORT_STATUS.FAILED,
          },
        },
      );
    } catch {
      console.error(`[Report] Failed state update: ${reportId}`);

      throw new ApiError(
        503,
        "Medical report completion could not be confirmed",
      );
    }

    // Remove uploaded asset when possible

    if (uploadAttempted) {
      const deleted = await deleteStegoImage(publicId);

      if (!deleted) {
        console.error(`[Report] Cloudinary cleanup required: ${reportId}`);
      }
    }

    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError(500, "Medical report creation failed");
  }
};

// ==========================================
// GET REPORT DETAILS
// ==========================================

export const getMedicalReportById = async ({
  actor,

  reportId,
}) => {
  const report = await getAccessibleReport(
    actor,

    reportId,
  );

  return serializeMedicalReport(report);
};

// ==========================================
// GET USER REPORTS
// ==========================================

export const getMyMedicalReports = async ({
  actor,

  page = 1,

  limit = 10,

  patientId,
}) => {
  const user = await getActiveActor(actor);

  const filter = buildReportAccessFilter(user);

  const currentPage = Number(page);

  const pageLimit = Number(limit);

  if (
    !Number.isSafeInteger(currentPage) ||
    currentPage < 1 ||
    currentPage > 10000 ||
    !Number.isSafeInteger(pageLimit) ||
    pageLimit < 1 ||
    pageLimit > 50
  ) {
    throw new ApiError(400, "Invalid pagination parameters");
  }

  // Optional patient filter for doctors

  if (patientId !== undefined) {
    if (user.role !== "doctor") {
      throw new ApiError(403, "Patient filtering is not permitted");
    }

    validateObjectId(
      patientId,

      "patient ID",
    );

    filter.patientId = patientId;
  }

  const skip = (currentPage - 1) * pageLimit;

  const [reports, total] = await Promise.all([
    MedicalReport.find(filter)

      .sort({
        createdAt: -1,

        _id: -1,
      })

      .skip(skip)

      .limit(pageLimit)

      .lean(),

    MedicalReport.countDocuments(filter),
  ]);

  return {
    reports: reports.map(serializeMedicalReport),

    pagination: {
      page: currentPage,

      limit: pageLimit,

      total,

      totalPages: Math.ceil(total / pageLimit),

      hasNextPage: currentPage * pageLimit < total,

      hasPreviousPage: currentPage > 1,
    },
  };
};

// ==========================================
// RETRIEVE ORIGINAL MEDICAL REPORT
// ==========================================

export const retrieveMedicalReport = async ({
  actor,

  reportId,

  sharedRequestId = null,
}) => {
  const isSharedAccess = sharedRequestId !== null;

  if (isSharedAccess) {
    validateObjectId(reportId, "report ID");
    validateObjectId(sharedRequestId, "shared request ID");
  }
  // 1. Validate access before cloud retrieval

  const report = isSharedAccess
    ? await getSharedAccessibleReport(
        actor,
        sharedRequestId,
        reportId,
        { includeStorageFields: true },
      )
    : await getAccessibleReport(
        actor,
        reportId,
        { includeStorageFields: true },
      );

  // 2. Download original stego image

  const stegoBuffer = await downloadStegoImage(report.cloudinaryPublicId);

  // 3. Verify PNG integrity

  if (
    !verifyFileHash(
      stegoBuffer,

      report.stegoImageHash,
    )
  ) {
    throw new ApiError(
      502,
      "Stored medical report failed integrity verification",
    );
  }

  // 4. Extract and decrypt original report

  let extracted;

  try {
    extracted = await extractMedicalReport({
      reportId: report._id,

      patientId: report.patientId,

      stegoBuffer,
    });
  } catch (error) {
    if (error.statusCode === 422) {
      throw new ApiError(502, "Stored medical report could not be decrypted");
    }

    throw error;
  }

  // 5. Verify original report bytes

  if (
    !verifyFileHash(
      extracted.buffer,

      report.originalFileHash,
    )
  ) {
    throw new ApiError(502, "Recovered report failed integrity verification");
  }

  // 6. Verify metadata

  if (
    extracted.size !== report.fileSize ||
    extracted.mimeType !== report.mimeType
  ) {
    throw new ApiError(502, "Recovered report metadata does not match");
  }

  // 7. Recheck permission before returning bytes

  if (isSharedAccess) {
    const currentReport = await getSharedAccessibleReport(
      actor,
      sharedRequestId,
      report._id,
      { includeStorageFields: true },
    );

    // Prevent delivery if storage metadata changed during retrieval.
    if (
      currentReport.cloudinaryPublicId !== report.cloudinaryPublicId ||
      currentReport.stegoImageHash !== report.stegoImageHash ||
      currentReport.originalFileHash !== report.originalFileHash ||
      currentReport.fileSize !== report.fileSize ||
      currentReport.mimeType !== report.mimeType ||
      currentReport.originalFileName !== report.originalFileName
    ) {
      throw new ApiError(
        409,
        "Medical report changed during retrieval. Please retry.",
      );
    }
  } else {
    await getAccessibleReport(
      actor,
      reportId,
    );
  }

  // 8. Return recovered medical report

  return {
    buffer: extracted.buffer,
    activityContext: {
      patientId: report.patientId, reportId: report._id,
      requestId: isSharedAccess ? sharedRequestId : null,
    },

    fileName: report.originalFileName,

    mimeType: report.mimeType,

    fileSize: report.fileSize,
  };
};


// ==========================================
// PHASE 7 PART D
// STEGANOGRAPHIC IMAGE RETRIEVAL
// ==========================================

const STEGO_PNG_SIGNATURE = Buffer.from([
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
// VERIFY STEGO IMAGE OWNERSHIP
// ==========================================

const getOwnedStegoReport = async ({
  actor,
  reportId,
}) => {
  // Verify active authenticated account

  const doctor = await getActiveActor(actor);

  // Only doctors can access stego images

  if (doctor.role !== "doctor") {
    throw new ApiError(
      403,
      "Only the uploading doctor can access the steganographic image",
    );
  }

  // Existing service verifies report ID,
  // ownership and active report status

  const report = await getAccessibleReport(
    doctor,
    reportId,
    {
      includeStorageFields: true,
    },
  );

  // Additional ownership check specifically
  // for steganographic image access

  if (
    String(report.doctorId) !==
    String(doctor._id)
  ) {
    throw new ApiError(
      404,
      "Medical report not found",
    );
  }

  // Verify required storage metadata

  if (
    !report.cloudinaryPublicId ||
    !report.stegoImageHash ||
    !Number.isSafeInteger(
      report.stegoImageSize
    ) ||
    report.stegoImageSize <= 0 ||
    !/^[a-f0-9]{64}$/i.test(
      report.stegoImageHash
    )
  ) {
    throw new ApiError(
      502,
      "Steganographic image metadata is unavailable",
    );
  }

  return report;
};

// ==========================================
// GET STEGANOGRAPHIC IMAGE INFORMATION
// ==========================================

export const getStegoImageInfo = async ({
  actor,
  reportId,
}) => {
  const report = await getOwnedStegoReport({
    actor,
    reportId,
  });

  return {
    reportId: String(report._id),

    fileName: `stego-${report._id}.png`,

    mimeType: "image/png",

    fileSize: report.stegoImageSize,

    sha256: report.stegoImageHash,

    // These algorithms describe our current
    // Phase 6 implementation.

    encryptionAlgorithm: "AES-256-GCM",

    steganographyTechnique: "LSB",

    hashAlgorithm: "SHA-256",

    storageProvider: "Cloudinary",

    storageAccess: "Authenticated",

    resourceType: "raw",

    status: report.status,

    createdAt: report.createdAt,

    // Metadata retrieval alone does not
    // verify current Cloudinary image bytes.

    integrityVerified: false,
  };
};

// ==========================================
// RETRIEVE ORIGINAL STEGANOGRAPHIC IMAGE
// ==========================================

export const retrieveStegoImage = async ({
  actor,
  reportId,
}) => {
  // 1. Validate doctor ownership

  const report = await getOwnedStegoReport({
    actor,
    reportId,
  });

  // 2. Retrieve original PNG from Cloudinary

  const buffer = await downloadStegoImage(
    report.cloudinaryPublicId,
  );

  // 3. Validate retrieved file format

  if (
    !Buffer.isBuffer(buffer) ||
    buffer.length < STEGO_PNG_SIGNATURE.length ||
    !buffer
      .subarray(0, STEGO_PNG_SIGNATURE.length)
      .equals(STEGO_PNG_SIGNATURE)
  ) {
    throw new ApiError(
      502,
      "Stored steganographic image is invalid",
    );
  }

  // 4. Verify SHA-256 integrity

  if (
    !verifyFileHash(
      buffer,
      report.stegoImageHash,
    )
  ) {
    throw new ApiError(
      502,
      "Stored steganographic image failed integrity verification",
    );
  }

  // 5. Verify stored image size

  if (
    buffer.length !== report.stegoImageSize
  ) {
    throw new ApiError(
      502,
      "Stored steganographic image size does not match",
    );
  }

  // 6. Recheck authorization before returning
  // confidential steganographic image bytes

  const currentReport =
    await getOwnedStegoReport({
      actor,
      reportId,
    });

  if (
    currentReport.stegoImageHash !==
      report.stegoImageHash ||
    currentReport.cloudinaryPublicId !==
      report.cloudinaryPublicId ||
    currentReport.stegoImageSize !==
      report.stegoImageSize
  ) {
    throw new ApiError(
      409,
      "Report storage changed during retrieval. Please retry.",
    );
  }

  // 7. Return verified original PNG

  return {
    buffer,
    activityContext: { patientId: report.patientId, reportId: report._id },

    fileName: `stego-${report._id}.png`,

    mimeType: "image/png",

    fileSize: buffer.length,

    sha256: report.stegoImageHash,

    integrityVerified: true,
  };
};
