import mongoose from "mongoose";

import assert from "node:assert/strict";

import { readFile } from "node:fs/promises";

import path from "node:path";

import { env } from "../config/env.js";

import {
  createMedicalReport,

  retrieveMedicalReport,
} from "../services/reportService.js";

const [
  doctorId,

  patientId,

  reportPath,

  coverPath,
] = process.argv.slice(2);

if (
  !doctorId ||
  !patientId ||
  !reportPath ||
  !coverPath
) {
  console.error(
    "Usage: node tests/reportIntegration.smoke.js DOCTOR_ID PATIENT_ID REPORT_PATH COVER_PATH"
  );

  process.exit(1);
}

try {
  // Use the same MongoDB URI as server.js

  await mongoose.connect(env.MONGO_URI);

  console.log("MongoDB connected");

  const reportBuffer =
    await readFile(reportPath);

  const coverBuffer =
    await readFile(coverPath);

  const extension = path
    .extname(reportPath)
    .toLowerCase();

  const mimeType =
    extension === ".pdf"
      ? "application/pdf"
      : "text/plain";

  const report =
    await createMedicalReport({
      actor: {
        _id: doctorId,
      },

      data: {
        patientId,

        title: "Phase 7 Integration Test",

        description:
          "Synthetic medical report test",

        reportType: "other",
      },

      report: {
        originalname:
          path.basename(reportPath),

        mimetype: mimeType,

        buffer: reportBuffer,
      },

      coverImage: {
        originalname:
          path.basename(coverPath),

        mimetype: "image/png",

        buffer: coverBuffer,
      },
    });

  console.log(
    "Report created:",

    report._id.toString()
  );

  assert.equal(
    report.status,

    "active"
  );

  // Verify doctor retrieval

  const doctorResult =
    await retrieveMedicalReport({
      actor: {
        _id: doctorId,
      },

      reportId: report._id,
    });

  assert.ok(
    doctorResult.buffer.equals(reportBuffer)
  );

  console.log(
    "Doctor report retrieval verified"
  );

  // Verify patient retrieval

  const patientResult =
    await retrieveMedicalReport({
      actor: {
        _id: patientId,
      },

      reportId: report._id,
    });

  assert.ok(
    patientResult.buffer.equals(reportBuffer)
  );

  console.log(
    "Patient report retrieval verified"
  );

  console.log(
    "Original and recovered reports are identical"
  );

  console.log(
    "Phase 7 integration smoke test passed"
  );
} catch (error) {
  console.error(
    "Integration test failed:",

    error.message
  );

  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}