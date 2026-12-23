import "../config/env.js";

import mongoose from "mongoose";

import assert from "node:assert/strict";

import connectDB from "../config/db.js";

import ReportRequest from "../models/ReportRequest.js";

import {
  REPORT_REQUEST_STATUS as STATUS,
} from "../constants/reportRequestConstants.js";

import {
  createReportRequest,
  acceptReportRequest,
} from "../services/reportRequestService.js";

import {
  getSharedAccessibleReport,
} from "../services/accessService.js";

import {
  hasValidEmergencyAccess,
} from "../services/emergencyService.js";

import {
  getEmergencyHistory,
  markEmergencyNotificationRead,
  cancelEmergencyAccess,
} from "../services/emergencyPatientService.js";

const createdRequestIds = [];

// ==========================================
// TEST CONFIGURATION
// ==========================================

const doctorA = process.env.TEST_DOCTOR_A_ID;

const doctorB = process.env.TEST_DOCTOR_B_ID;

const patientId = process.env.TEST_PATIENT_ID;

const reportId = process.env.TEST_REPORT_ID;

const assertAccessDenied = async (
  actor,
  requestId,
  id
) => {
  await assert.rejects(
    () =>
      getSharedAccessibleReport(
        actor,
        requestId,
        id
      ),

    (error) =>
      error.statusCode === 403
  );
};

// ==========================================
// EMERGENCY SMOKE TEST
// ==========================================

const run = async () => {
  console.log(
    "=========================================="
  );

  console.log(
    "PHASE 10 - EMERGENCY ACCESS SMOKE TEST"
  );

  console.log(
    "=========================================="
  );

  // Prevent accidental execution

  assert.equal(
    process.env.EMERGENCY_SMOKE_TEST,
    "1",
    "Enable EMERGENCY_SMOKE_TEST explicitly"
  );

  for (const id of [
    doctorA,
    doctorB,
    patientId,
    reportId,
  ]) {
    assert.ok(
      mongoose.isObjectIdOrHexString(id),
      "Valid test ObjectIds are required"
    );
  }

  assert.notEqual(
    doctorA,
    doctorB
  );

  await connectDB();

  // Only allow a separate test database

  assert.ok(
    mongoose.connection.name.endsWith("_test"),

    "Smoke test database name must end with _test"
  );

  // ==========================================
  // TEST 1 - CREATE EMERGENCY REQUEST
  // ==========================================

  const request = await createReportRequest(
    doctorA,

    {
      recipientDoctorId: doctorB,

      patientId,

      purpose: "Emergency smoke test",

      isEmergency: true,

      emergencyReason:
        "Fictional emergency request for backend integration testing.",
    }
  );

  createdRequestIds.push(request._id);

  assert.equal(
    request.status,
    STATUS.PENDING
  );

  console.log(
    "PASS: Emergency request created"
  );

  // ==========================================
  // TEST 2 - PREMATURE ACCESS DENIED
  // ==========================================

  await assertAccessDenied(
    { _id: doctorA },
    request._id,
    reportId
  );

  console.log(
    "PASS: Pending emergency access denied"
  );

  // ==========================================
  // TEST 3 - DOCTOR B ACCEPTS
  // ==========================================

  const granted = await acceptReportRequest(
    doctorB,

    request._id,

    {
      reportId,

      responseMessage:
        "Emergency smoke test approval",
    }
  );

  assert.equal(
    granted.status,
    STATUS.EMERGENCY_GRANTED
  );

  assert.equal(
    granted.consentBypassed,
    true
  );

  assert.equal(
    granted.consentDecidedAt,
    null
  );

  console.log(
    "PASS: Emergency authorization granted"
  );

  // ==========================================
  // TEST 4 - SHARED REPORT AUTHORIZATION
  // ==========================================

  const sharedReport =
    await getSharedAccessibleReport(
      { _id: doctorA },

      request._id,

      reportId
    );

  assert.equal(
    String(sharedReport._id),

    String(reportId)
  );

  console.log(
    "PASS: Requesting doctor authorized"
  );

  // ==========================================
  // TEST 5 - PATIENT NOTIFICATION
  // ==========================================

  const history = await getEmergencyHistory({
    actor: {
      _id: patientId,
    },

    unreadOnly: true,

    page: 1,

    limit: 50,
  });

  assert.ok(
    history.data.some(
      (item) =>
        String(item._id) ===
        String(request._id)
    )
  );

  console.log(
    "PASS: Patient notification available"
  );

  // ==========================================
  // TEST 6 - MARK NOTIFICATION AS READ
  // ==========================================

  const notification =
    await markEmergencyNotificationRead({
      actor: {
        _id: patientId,
      },

      requestId: request._id,
    });

  assert.ok(
    notification.emergencyNotificationReadAt
  );

  assert.equal(
    notification.isNotificationUnread,
    false
  );

  console.log(
    "PASS: Notification marked as read"
  );

  // ==========================================
  // TEST 7 - EXACT EXPIRY BOUNDARY
  // ==========================================

  const storedRequest =
    await ReportRequest.findById(
      request._id
    );

  assert.equal(
    hasValidEmergencyAccess(
      storedRequest,

      storedRequest.accessExpiresAt
    ),

    false
  );

  console.log(
    "PASS: Access denied at exact expiry time"
  );

  // ==========================================
  // TEST 8 - PATIENT REVOKES ACCESS
  // ==========================================

  const revoked =
    await cancelEmergencyAccess({
      actor: {
        _id: patientId,
      },

      requestId: request._id,

      reason: "Smoke test cancellation",
    });

  assert.equal(
    revoked.status,
    STATUS.REVOKED
  );

  assert.equal(
    revoked.isActive,
    false
  );

  console.log(
    "PASS: Patient revoked emergency access"
  );

  // ==========================================
  // TEST 9 - REVOKED ACCESS DENIED
  // ==========================================

  await assertAccessDenied(
    { _id: doctorA },

    request._id,

    reportId
  );

  console.log(
    "PASS: Revoked emergency access denied"
  );

  // ==========================================
  // TEST 10 - NORMAL CONSENT REGRESSION
  // ==========================================

  const normalRequest =
    await createReportRequest(
      doctorA,

      {
        recipientDoctorId: doctorB,

        patientId,

        purpose: "Normal request regression test",
      }
    );

  createdRequestIds.push(normalRequest._id);

  const normalAccepted =
    await acceptReportRequest(
      doctorB,

      normalRequest._id,

      {
        reportId,
      }
    );

  assert.equal(
    normalAccepted.status,
    STATUS.AWAITING_CONSENT
  );

  assert.equal(
    normalAccepted.consentBypassed,
    false
  );

  await assertAccessDenied(
    { _id: doctorA },

    normalRequest._id,

    reportId
  );

  console.log(
    "PASS: Normal request still requires patient consent"
  );

  console.log(
    "\nALL 10 EMERGENCY SMOKE TESTS PASSED"
  );
};

// ==========================================
// EXECUTE AND CLEAN UP TEST RECORDS
// ==========================================

try {
  await run();

} catch (error) {
  console.error(
    "SMOKE TEST FAILED:",
    error.message
  );

  process.exitCode = 1;

} finally {
  try {
    if (
      createdRequestIds.length > 0 &&
      mongoose.connection.name?.endsWith("_test")
    ) {
      await ReportRequest.deleteMany({
        _id: {
          $in: createdRequestIds,
        },
      });

      console.log(
        "Temporary smoke test requests removed"
      );
    }
  } finally {
    await mongoose.disconnect();
  }
}