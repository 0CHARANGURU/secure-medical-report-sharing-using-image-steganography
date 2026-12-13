import test from "node:test";

import assert from "node:assert/strict";

import mongoose from "mongoose";

import {
  generateFileHash,

  verifyFileHash,

  isValidFileHash,
} from "../utils/hashFile.js";

import MedicalReport, {
  REPORT_STATUS,
} from "../models/MedicalReport.js";

import { validateReportFiles } from "../middleware/uploadMiddleware.js";

// ==========================================
// HASH TESTS
// ==========================================

test("Generate correct SHA-256 hash", () => {
  const buffer = Buffer.from("abc");

  const hash = generateFileHash(buffer);

  assert.equal(
    hash,

    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );
});

test("Verify unchanged report buffer", () => {
  const buffer = Buffer.from(
    "Medical report test"
  );

  const hash = generateFileHash(buffer);

  assert.equal(
    verifyFileHash(buffer, hash),

    true
  );
});

test("Reject modified report buffer", () => {
  const original = Buffer.from(
    "Original medical report"
  );

  const modified = Buffer.from(
    "Modified medical report"
  );

  const hash = generateFileHash(original);

  assert.equal(
    verifyFileHash(modified, hash),

    false
  );
});

test("Reject invalid SHA-256 hash", () => {
  assert.equal(
    isValidFileHash("invalid-hash"),

    false
  );
});

// ==========================================
// MODEL TESTS
// ==========================================

const buildReport = () => {
  return new MedicalReport({
    doctorId: new mongoose.Types.ObjectId(),

    patientId: new mongoose.Types.ObjectId(),

    title: "Test Blood Report",

    reportType: "blood_test",

    originalFileName: "report.pdf",

    mimeType: "application/pdf",

    fileSize: 100,

    originalFileHash: "a".repeat(64),

    cloudinaryPublicId:
      "medical-reports/test.png",
  });
};

test("Processing report validates successfully", async () => {
  const report = buildReport();

  await report.validate();

  assert.equal(
    report.status,

    REPORT_STATUS.PROCESSING
  );
});

test("Active report requires storage metadata", async () => {
  const report = buildReport();

  report.status = REPORT_STATUS.ACTIVE;

  await assert.rejects(
    report.validate()
  );
});

test("Active report validates with storage metadata", async () => {
  const report = buildReport();

  report.status = REPORT_STATUS.ACTIVE;

  report.stegoImageHash = "b".repeat(64);

  report.stegoImageSize = 5000;

  report.cloudinaryAssetId = "test-asset-id";

  await report.validate();
});

test("Private report fields are hidden in JSON", () => {
  const report = buildReport();

  const json = report.toJSON();

  assert.equal(
    json.originalFileHash,

    undefined
  );

  assert.equal(
    json.cloudinaryPublicId,

    undefined
  );
});

// ==========================================
// FILE VALIDATION TESTS
// ==========================================

const coverImage = {
  originalname: "cover.png",

  mimetype: "image/png",

  // Signature-only fixture for middleware testing.
  // Not a complete valid PNG.

  buffer: Buffer.from([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
  ]),
};

test("Accept PDF file signature", () => {
  const report = {
    originalname: "report.pdf",

    mimetype: "application/pdf",

    buffer: Buffer.from(
      "%PDF-1.7\nTest"
    ),
  };

  const result = validateReportFiles(
    report,

    coverImage
  );

  assert.equal(
    result.report.mimetype,

    "application/pdf"
  );
});

test("Reject fake PDF file", () => {
  const report = {
    originalname: "fake.pdf",

    mimetype: "application/pdf",

    buffer: Buffer.from("Not a PDF"),
  };

  assert.throws(() => {
    validateReportFiles(
      report,

      coverImage
    );
  });
});

test("Reject missing report file", () => {
  assert.throws(() => {
    validateReportFiles(
      null,

      coverImage
    );
  });
});

test("Reject invalid PNG signature", () => {
  const report = {
    originalname: "report.txt",

    mimetype: "text/plain",

    buffer: Buffer.from("Test report"),
  };

  assert.throws(() => {
    validateReportFiles(
      report,

      {
        ...coverImage,

        buffer: Buffer.from("Not a PNG"),
      }
    );
  });
});