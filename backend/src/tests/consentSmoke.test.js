import "dotenv/config";
import axios from "axios";
import assert from "node:assert/strict";

// This script modifies two TEST requests. Never use real patient data.
// Use two fresh AWAITING_CONSENT requests, both for the test patient
// and requester doctor, with different recipient doctors (unique index).
const required = [
  "CLIENT_URL",
  "PHASE9_PATIENT_IDENTIFIER", "PHASE9_PATIENT_PASSWORD",
  "PHASE9_OTHER_PATIENT_IDENTIFIER", "PHASE9_OTHER_PATIENT_PASSWORD",
  "PHASE9_DOCTOR_IDENTIFIER", "PHASE9_DOCTOR_PASSWORD",
  "PHASE9_OTHER_DOCTOR_IDENTIFIER", "PHASE9_OTHER_DOCTOR_PASSWORD",
  "PHASE9_APPROVE_REQUEST_ID", "PHASE9_APPROVE_REPORT_ID",
  "PHASE9_DENY_REQUEST_ID", "PHASE9_DENY_REPORT_ID",
];
for (const key of required) {
  if (!process.env[key]) throw new Error("Missing test variable: " + key);
}

const env = process.env;
const baseURL = env.PHASE9_API_URL || "http://localhost:5000/api";
const origin = new URL(env.CLIENT_URL).origin;
const baseHeaders = { Origin: origin, Referer: origin + "/" };
const approveId = env.PHASE9_APPROVE_REQUEST_ID;
const approveReport = env.PHASE9_APPROVE_REPORT_ID;
const denyId = env.PHASE9_DENY_REQUEST_ID;
const denyReport = env.PHASE9_DENY_REPORT_ID;

for (const id of [approveId, approveReport, denyId, denyReport]) {
  assert.match(id, /^[0-9a-f]{24}$/i, "Expected MongoDB ObjectId");
}
assert.notEqual(approveId, denyId);
assert.notEqual(approveReport, denyReport);

const session = () => axios.create({
  baseURL,
  headers: baseHeaders,
  timeout: 60000,
  validateStatus: () => true,
  maxRedirects: 0,
});

const login = async (identifier, password) => {
  const client = session();
  const response = await client.post("/auth/login", { identifier, password });
  assert.equal(response.status, 200, "Test login failed");
  const cookies = response.headers["set-cookie"] || [];
  assert.ok(cookies.length, "Login did not return session cookie");
  client.defaults.headers.common.Cookie = cookies.map((s) => s.split(";")[0]).join("; ");
  return client;
};

const expect = (response, status, label) => {
  assert.equal(response.status, status, label);
  console.log("PASS:", label);
};

const route = "/consents";
const shared = (request, report, action) =>
  route + "/shared-reports/" + request + "/" + report + "/" + action;

const main = async () => {
  console.log("PHASE 9 — CONSENT SMOKE TEST");
  const patient = await login(env.PHASE9_PATIENT_IDENTIFIER, env.PHASE9_PATIENT_PASSWORD);
  const otherPatient = await login(env.PHASE9_OTHER_PATIENT_IDENTIFIER, env.PHASE9_OTHER_PATIENT_PASSWORD);
  const doctor = await login(env.PHASE9_DOCTOR_IDENTIFIER, env.PHASE9_DOCTOR_PASSWORD);
  const otherDoctor = await login(env.PHASE9_OTHER_DOCTOR_IDENTIFIER, env.PHASE9_OTHER_DOCTOR_PASSWORD);
  const guest = session();

  expect(await guest.get(route + "/pending"), 401, "Unauthenticated request blocked");
  expect(await doctor.get(route + "/pending"), 403, "Doctor cannot list patient consent");
  expect(await patient.get(route + "/shared-reports"), 403, "Patient cannot list doctor grants");
  expect(await patient.get(route + "/not-an-object-id"), 400, "Invalid ID blocked");

  const pending = await patient.get(route + "/pending");
  expect(pending, 200, "Pending consent list");
  assert.ok(Array.isArray(pending.data.data));
  for (const [requestId, reportId] of [[approveId, approveReport], [denyId, denyReport]]) {
    const details = await patient.get(route + "/" + requestId);
    expect(details, 200, "Patient can review test request");
    assert.equal(details.data.data.status, "AWAITING_CONSENT", "Use fresh fixtures");
    assert.equal(String(details.data.data.reportId), reportId);
    expect(await doctor.get(shared(requestId, reportId, "preview")), 403,
      "Preview blocked before consent");
  }

  expect(await otherPatient.get(route + "/" + approveId), 404, "Other patient cannot see request");
  expect(await otherPatient.patch(route + "/" + approveId + "/approve", { message: "" }),
    404, "Other patient cannot approve");
  expect(await doctor.patch(route + "/" + approveId + "/approve", { message: "" }),
    403, "Doctor cannot approve");
  expect(await patient.patch(route + "/" + approveId + "/approve", { status: "APPROVED" }),
    400, "Unexpected decision fields blocked");
  expect(await patient.patch(route + "/" + approveId + "/approve", { message: "a".repeat(501) }),
    400, "Oversized decision message blocked");

  // Competing approval requests: exactly one must succeed.
  const approvals = await Promise.all([
    patient.patch(route + "/" + approveId + "/approve", { message: "Approved test report" }),
    patient.patch(route + "/" + approveId + "/approve", { message: "Duplicate test decision" }),
  ]);
  assert.deepEqual(approvals.map((r) => r.status).sort(), [200, 409]);
  assert.equal(approvals.find((r) => r.status === 200).data.data.status, "APPROVED");
  console.log("PASS: Atomic consent approval and duplicate rejection");

  expect(await patient.patch(route + "/" + approveId + "/deny", { message: "" }),
    409, "Cannot deny an already approved request");

  const details = await doctor.get(route + "/shared-reports/" + approveId);
  expect(details, 200, "Doctor can see approved report details");
  assert.equal(String(details.data.data.reportId), approveReport);
  assert.ok(details.data.data.report);
  assert.ok(!Object.hasOwn(details.data.data.report, "cloudinaryPublicId"));
  assert.ok(!Object.hasOwn(details.data.data.report, "originalFileHash"));

  const list = await doctor.get(route + "/shared-reports");
  expect(list, 200, "Doctor shared report list");
  assert.ok(Array.isArray(list.data.data));

  expect(await otherDoctor.get(route + "/shared-reports/" + approveId), 403,
    "Unrelated doctor cannot see approved report");
  expect(await otherDoctor.get(shared(approveId, approveReport, "download")), 403,
    "Unrelated doctor cannot download");
  expect(await doctor.get(shared(approveId, denyReport, "download")), 403,
    "Consent cannot authorize another report");

  const preview = await doctor.get(shared(approveId, approveReport, "preview"),
    { responseType: "arraybuffer" });
  expect(preview, 200, "Approved report preview");
  assert.ok(preview.data.byteLength > 0);
  assert.match(preview.headers["cache-control"] || "", /no-store/);
  assert.match(preview.headers["content-disposition"] || "", /^(inline|attachment)/);

  const download = await doctor.get(shared(approveId, approveReport, "download"),
    { responseType: "arraybuffer" });
  expect(download, 200, "Approved report download");
  assert.match(download.headers["content-disposition"] || "", /^attachment/);
  assert.deepEqual(Buffer.from(download.data), Buffer.from(preview.data));
  console.log("PASS: Preview and download return identical original bytes");

  const denied = await patient.patch(route + "/" + denyId + "/deny",
    { message: "Denied test report" });
  expect(denied, 200, "Patient denies second consent");
  assert.equal(denied.data.data.status, "DENIED");
  assert.equal(denied.data.data.isActive, false);
  assert.equal(denied.data.data.accessGrantedAt, null);

  expect(await patient.patch(route + "/" + denyId + "/approve", { message: "" }),
    409, "Denied consent cannot later be approved");
  expect(await doctor.get(shared(denyId, denyReport, "download")), 403,
    "Denied report cannot be downloaded");

  const history = await patient.get(route + "/history");
  expect(history, 200, "Patient consent history");
  assert.ok(Array.isArray(history.data.data));
  const deniedDetail = await patient.get(route + "/" + denyId);
  expect(deniedDetail, 200, "Inactive denied consent remains visible");
  assert.equal(deniedDetail.data.data.status, "DENIED");

  console.log("ALL PHASE 9 CONSENT CHECKS PASSED");
};

main().catch((error) => {
  // Avoid printing Axios configuration, passwords, cookies or report bytes.
  console.error("FAIL:", error.message);
  process.exitCode = 1;
});