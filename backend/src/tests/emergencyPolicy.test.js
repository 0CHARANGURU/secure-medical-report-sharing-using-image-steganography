import test from "node:test";

import assert from "node:assert/strict";

import {
  validateEmergencyInput,
  buildEmergencyGrantFields,
  hasValidEmergencyAccess,
  hasValidSharedAccess,
} from "../services/emergencyService.js";

import {
  REPORT_REQUEST_STATUS as STATUS,
} from "../constants/reportRequestConstants.js";

process.env.EMERGENCY_ACCESS_DURATION_HOURS = "24";

const doctorA = "507f1f77bcf86cd799439011";
const doctorB = "507f1f77bcf86cd799439012";
const patient = "507f1f77bcf86cd799439013";
const report = "507f1f77bcf86cd799439014";

const now = new Date(
  "2026-12-22T10:00:00.000Z"
);

const pendingRequest = {
  requesterDoctorId: doctorA,

  recipientDoctorId: doctorB,

  patientId: patient,

  isEmergency: true,

  emergencyReason:
    "Patient is unconscious and the previous report is required.",

  status: STATUS.PENDING,

  isActive: true,
};

const createGrant = () => ({
  ...pendingRequest,

  ...buildEmergencyGrantFields({
    request: pendingRequest,

    approvedBy: doctorB,

    reportId: report,

    now,
  }),
});

// ==========================================
// TEST 1 - NORMAL REQUEST
// ==========================================

test("Normal request input is accepted", () => {
  assert.deepEqual(
    validateEmergencyInput({}),
    {
      isEmergency: false,
      emergencyReason: "",
    }
  );
});

// ==========================================
// TEST 2 - MISSING EMERGENCY REASON
// ==========================================

test("Emergency reason is mandatory", () => {
  assert.throws(() =>
    validateEmergencyInput({
      isEmergency: true,
      emergencyReason: "",
    })
  );
});

// ==========================================
// TEST 3 - INVALID FLAG
// ==========================================

test("String emergency flag is rejected", () => {
  assert.throws(() =>
    validateEmergencyInput({
      isEmergency: "true",
    })
  );
});

// ==========================================
// TEST 4 - VALID EMERGENCY JUSTIFICATION
// ==========================================

test("Valid emergency reason is accepted", () => {
  const result = validateEmergencyInput({
    isEmergency: true,

    emergencyReason:
      pendingRequest.emergencyReason,
  });

  assert.equal(result.isEmergency, true);
});

// ==========================================
// TEST 5 - SELF APPROVAL
// ==========================================

test("Requester cannot approve own emergency", () => {
  assert.throws(() =>
    buildEmergencyGrantFields({
      request: pendingRequest,

      approvedBy: doctorA,

      reportId: report,

      now,
    })
  );
});

// ==========================================
// TEST 6 - EMERGENCY GRANT
// ==========================================

test("Emergency grant bypasses patient consent", () => {
  const grant = createGrant();

  assert.equal(
    grant.status,
    STATUS.EMERGENCY_GRANTED
  );

  assert.equal(
    grant.consentBypassed,
    true
  );

  assert.equal(
    grant.consentDecidedAt,
    null
  );

  assert.equal(
    grant.accessExpiresAt.getTime() -
      grant.accessGrantedAt.getTime(),

    24 * 60 * 60 * 1000
  );
});

// ==========================================
// TEST 7 - ACTIVE EMERGENCY ACCESS
// ==========================================

test("Active emergency grant is valid", () => {
  assert.equal(
    hasValidEmergencyAccess(
      createGrant(),
      now
    ),
    true
  );
});

// ==========================================
// TEST 8 - ACCESS EXPIRATION
// ==========================================

test("Access is denied at exact expiry time", () => {
  const grant = createGrant();

  assert.equal(
    hasValidEmergencyAccess(
      grant,
      grant.accessExpiresAt
    ),
    false
  );
});

// ==========================================
// TEST 9 - REVOKED ACCESS
// ==========================================

test("Revoked emergency grant is denied", () => {
  const grant = {
    ...createGrant(),

    status: STATUS.REVOKED,

    revokedAt: now,

    isActive: false,
  };

  assert.equal(
    hasValidSharedAccess(grant, now),
    false
  );
});

// ==========================================
// TEST 10 - PENDING EMERGENCY
// ==========================================

test("Pending emergency request grants no access", () => {
  assert.equal(
    hasValidSharedAccess(
      pendingRequest,
      now
    ),
    false
  );
});

// ==========================================
// TEST 11 - NORMAL PHASE 9 ACCESS
// ==========================================

test("Normal approved consent remains valid", () => {
  const normalGrant = {
    status: STATUS.APPROVED,

    reportId: report,

    consentDecidedAt: now,

    accessGrantedAt: now,

    isActive: true,
  };

  assert.equal(
    hasValidSharedAccess(
      normalGrant,
      now
    ),
    true
  );
});

// ==========================================
// TEST 12 - MISSING EXPIRY DATE
// ==========================================

test("Emergency grant without expiry is denied", () => {
  const grant = {
    ...createGrant(),

    accessExpiresAt: null,
  };

  assert.equal(
    hasValidSharedAccess(grant, now),
    false
  );
});

// ==========================================
// TEST 13 - INVALID APPROVING DOCTOR
// ==========================================

test("Incorrect emergency approver is denied", () => {
  const grant = {
    ...createGrant(),

    emergencyApprovedBy: doctorA,
  };

  assert.equal(
    hasValidSharedAccess(grant, now),
    false
  );
});

// ==========================================
// TEST 14 - FALSE PATIENT CONSENT
// ==========================================

test("Emergency grant with consent timestamp is denied", () => {
  const grant = {
    ...createGrant(),

    consentDecidedAt: now,
  };

  assert.equal(
    hasValidSharedAccess(grant, now),
    false
  );
});