import assert from "node:assert/strict";

// Run only against a local test database and disposable approved requests.
// Use: node --env-file=.env.phase11-test src/tests/accessRevocationSmokeTest.js
const env = process.env;
const required = (key) => {
  if (!env[key]) throw new Error(`Missing test setting: ${key}`);
  return env[key];
};
if (env.PHASE11_ALLOW_TEST_REVOKE !== "YES") {
  throw new Error(
    "Set PHASE11_ALLOW_TEST_REVOKE=YES for disposable test requests only.",
  );
}
const base = new URL(env.PHASE11_API_URL || "http://localhost:5000/api/");
if (
  !["http:", "https:"].includes(base.protocol) ||
  !["localhost", "127.0.0.1", "[::1]"].includes(base.hostname) ||
  base.username ||
  base.password ||
  base.search ||
  base.hash
) {
  throw new Error("Smoke test requires a local API URL");
}
if (!base.pathname.endsWith("/")) base.pathname += "/";
const oid = (name) => {
  const value = required(name);
  if (!/^[a-f0-9]{24}$/i.test(value))
    throw new Error(`Invalid ID setting: ${name}`);
  return value;
};
const requestId = oid("PHASE11_REQUEST_ID");
const reportId = oid("PHASE11_REPORT_ID");
const grantPath = `access-grants/${requestId}/revoke`;
const reportPath = `consents/shared-reports/${requestId}/${reportId}`;

const call = async (
  path,
  { method = "GET", cookie, body, expected, json = false } = {},
) => {
  const url = new URL(path, base);
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) {
    throw new Error("Invalid local API path");
  }
  const response = await fetch(url, {
    method,
    redirect: "error",
    signal: AbortSignal.timeout(30000),
    headers: {
      ...(env.CLIENT_URL ? { Origin: env.CLIENT_URL } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (
    expected !== undefined &&
    ![].concat(expected).includes(response.status)
  ) {
    await response.body?.cancel();
    throw new Error(
      `Expected HTTP ${[].concat(expected).join("/")} but got ${response.status}`,
    );
  }
  const cookies = response.headers.getSetCookie();
  const data = json
    ? await response.json()
    : (await response.body?.cancel(), null);
  return { status: response.status, cookies, data };
};
const login = async (prefix) => {
  const result = await call("auth/login", {
    method: "POST",
    body: {
      identifier: required(`PHASE11_${prefix}_IDENTIFIER`),
      password: required(`PHASE11_${prefix}_PASSWORD`),
    },
    expected: 200,
  });
  const cookie = result.cookies.map((value) => value.split(";")[0]).join("; ");
  assert.ok(cookie, "Login did not return authentication cookies");
  return cookie;
};
const test = async (name, fn) => {
  await fn();
  console.log(`PASS: ${name}`);
};
const patch = (cookie, body, expected, json = false) =>
  call(grantPath, { method: "PATCH", cookie, body, expected, json });

const run = async () => {
  const [patient, outsider, doctor] = await Promise.all([
    login("PATIENT"),
    login("OTHER_PATIENT"),
    login("DOCTOR"),
  ]);
  // PHASE 11 - VERIFY TEST ACCOUNT IDENTITIES

const getSessionUser = async (cookie) => {
    const { data } = await call("auth/me", {
        cookie,
        expected: 200,
        json: true,
    });

    const candidates = [
        data?.data?.user,
        data?.user,
        data?.data,
        data,
    ];

    const user = candidates.find(
        (item) => item &&
            (item._id || item.id) &&
            item.role
    );

    assert.ok(user, "Unable to identify authenticated user");

    return user;
};

const [ownerUser, outsiderUser, doctorUser] =
    await Promise.all([
        getSessionUser(patient),
        getSessionUser(outsider),
        getSessionUser(doctor),
    ]);

const ownerId = String(ownerUser._id || ownerUser.id);

const outsiderId = String(
    outsiderUser._id || outsiderUser.id
);

assert.equal(ownerUser.role, "patient");
assert.equal(outsiderUser.role, "patient");
assert.equal(doctorUser.role, "doctor");

assert.notEqual(
    ownerId,
    outsiderId,
    "CONFIGURATION ERROR: Both patient credentials authenticate the same account"
);

console.log("PASS: Test accounts are different");

// Verify selected grant belongs to the intended patient.
// This test expects a recent disposable request.

const { data: history } = await call(
    "access-grants?page=1&limit=100",
    {
        cookie: patient,
        expected: 200,
        json: true,
    }
);

const selectedGrant = history.requests.find(
    (request) => String(request._id) === requestId
);
console.log("\n========== TEST ACCOUNT DETAILS ==========");

console.table([
    {
        account: "Intended Patient",
        userId: ownerUser.userId,
        mongoId: String(ownerUser._id || ownerUser.id),
    },
    {
        account: "Other Patient",
        userId: outsiderUser.userId,
        mongoId: String(outsiderUser._id || outsiderUser.id),
    },
    {
        account: "Requesting Doctor",
        userId: doctorUser.userId,
        mongoId: String(doctorUser._id || doctorUser.id),
    },
]);

console.log("\n========== SELECTED REQUEST ==========");

console.log({
    requestId,
    reportId,

    foundInPatientHistory: Boolean(selectedGrant),

    patientId: selectedGrant?.patientId,

    requesterDoctorId: selectedGrant?.requesterDoctorId,

    recipientDoctorId: selectedGrant?.recipientDoctorId,

    status: selectedGrant?.status,

    isActive: selectedGrant?.isActive,
});

console.log("======================================\n");

assert.ok(
    selectedGrant,
    "CONFIGURATION ERROR: Selected request is not in the intended patient's first 100 access records"
);

assert.equal(
    String(
        selectedGrant.patientId?._id ||
        selectedGrant.patientId
    ),
    ownerId,
    "CONFIGURATION ERROR: Request belongs to another patient"
);

assert.equal(
    String(
        selectedGrant.reportId?._id ||
        selectedGrant.reportId
    ),
    reportId,
    "CONFIGURATION ERROR: Wrong report ID"
);

assert.equal(
    String(
        selectedGrant.requesterDoctorId?._id ||
        selectedGrant.requesterDoctorId
    ),
    String(doctorUser._id || doctorUser.id),
    "CONFIGURATION ERROR: Wrong requesting doctor"
);

assert.equal(
    selectedGrant.status,
    "APPROVED",
    "CONFIGURATION ERROR: Use a fresh approved request"
);

assert.equal(selectedGrant.isActive, true);
assert.equal(selectedGrant.canRevoke, true);
assert.equal(selectedGrant.revocationMode, "normal");

console.log("PASS: Test request ownership verified");
  await test("Unauthorized request blocked", () =>
    call("access-grants", { expected: 401 }));
  await test("Patient can list permissions", async () => {
    const { data } = await call("access-grants?page=1&limit=10", {
      cookie: patient,
      expected: 200,
      json: true,
    });
    assert.ok(Array.isArray(data.requests));
  });
  await test("Doctor cannot revoke", () =>
    patch(doctor, { reason: "Test" }, 403));
  await test("Another patient cannot revoke", () =>
    patch(outsider, { reason: "Test" }, 404));
  await test("Unexpected body field rejected", () =>
    patch(patient, { patientId: requestId }, 400));
  await test("Invalid pagination rejected", () =>
    call("access-grants?page=0", {
      cookie: patient,
      expected: 400,
    }));
  const stegoPath = env.PHASE11_STEGO_PATH; // actual URL path relative to /api/
  const paths = [`${reportPath}/preview`, `${reportPath}/download`];
  if (stegoPath) paths.push(stegoPath);
  else
    console.log(
      "SKIP: stego endpoint (set PHASE11_STEGO_PATH to the existing relative URL)",
    );
  for (const [i, path] of paths.entries()) {
    await test(`Pre-revocation retrieval ${i + 1}`, () =>
      call(path, { cookie: doctor, expected: 200 }));
  }
  await test("Patient revokes own grant", async () => {
    const { data } = await patch(
      patient,
      { reason: "Phase 11 disposable test" },
      200,
      true,
    );
    assert.equal(data.data.status, "REVOKED");
    assert.equal(data.data.isActive, false);
    assert.ok(data.data.revokedAt);
    assert.ok(data.data.revokedBy);
  });
  await test("Repeated revocation blocked", () =>
    patch(patient, { reason: "Repeated" }, 409));
  for (const [i, path] of paths.entries()) {
    await test(`Post-revocation retrieval ${i + 1} denied`, () =>
      call(path, {
        cookie: doctor,
        expected: 403,
      }));
  }
  console.log("Phase 11 normal access smoke test complete.");
};
run().catch((error) => {
  console.error("FAIL:", error.message);
  process.exitCode = 1;
});
