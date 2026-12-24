import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import express from "express";
import cookieParser from "cookie-parser";
import request from "supertest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AuditLog from "../models/AuditLog.js";
import Notification from "../models/Notification.js";
import notificationRoutes from "../routes/notificationRoutes.js";
import auditRoutes from "../routes/auditRoutes.js";
import { recordActivity } from "../services/activityEventService.js";
import { ROLES } from "../constants/roles.js";
import { AUDIT_ACTIONS, AUDIT_OUTCOMES } from "../constants/auditActions.js";
import { NOTIFICATION_TYPES } from "../constants/notificationTypes.js";

const uri = process.env.PHASE12_TEST_MONGO_URI;
const dbName = "phase12_activity_http_test";
const origin = process.env.CLIENT_URL || "http://localhost:5173";
const ids = Array.from({ length: 5 }, () => new mongoose.Types.ObjectId());
const eventIds = Array.from({ length: 3 }, () => randomUUID());
const reportIds = Array.from({ length: 3 }, () => new mongoose.Types.ObjectId());
const secret = randomBytes(32).toString("hex");
const previousSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = secret;
const nonce = randomUUID();

const app = express();
app.use(express.json(), cookieParser());
// Isolated harness mirrors the supplied app.js origin gate.
// The local application must additionally pass the manual Postman tests.
app.use("/api", (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method) || req.get("origin") === origin) return next();
  return res.status(403).json({ success: false, message: "Untrusted request origin" });
});
app.use("/api/notifications", notificationRoutes);
app.use("/api/audit", auditRoutes);
app.use((err, req, res, next) => {
  res.status(err.statusCode || 500).json({ success: false, message: err.statusCode ? err.message : "Internal server error" });
});
const agent = request(app);

function cookie(user, tokenVersion = user.tokenVersion) {
  const token = jwt.sign(
    { sub: String(user._id), tokenVersion },
    secret,
    { algorithm: "HS256", expiresIn: "10m", issuer: "medical-report-api", audience: "medical-report-client" }
  );
  return "accessToken=" + token;
}
async function seed(index, role, extra = {}) {
  return User.create({
    _id: ids[index],
    userId: "T12-" + nonce + "-" + index,
    name: "Synthetic test account",
    email: nonce + "-" + index + "@example.invalid",
    passwordHash: "NOT-A-REAL-PASSWORD-HASH",
    role, isActive: true, mustChangePassword: false, tokenVersion: 0,
    ...extra,
  });
}
async function createFixture(index, doctor, patient) {
  return recordActivity({
    audit: {
      eventId: eventIds[index], actorId: doctor._id, actorRole: ROLES.DOCTOR,
      action: AUDIT_ACTIONS.REPORT_UPLOADED, outcome: AUDIT_OUTCOMES.SUCCESS,
      patientId: patient._id, reportId: reportIds[index],
    },
    notifications: [{ recipientId: patient._id, type: NOTIFICATION_TYPES.REPORT_UPLOADED }],
  });
}

console.log("\nPHASE 12 - PART B HTTP SMOKE TEST\n");

if (!uri) {
  console.error("Set PHASE12_TEST_MONGO_URI to your local TEST MongoDB.");
  process.exitCode = 1;
} else {
  try {
    await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 5000 });
    assert.equal(mongoose.connection.name, dbName);
    await Promise.all([User.createIndexes(), AuditLog.createIndexes(), Notification.createIndexes()]);
    const patient = await seed(0, ROLES.PATIENT);
    const other = await seed(1, ROLES.PATIENT);
    const doctor = await seed(2, ROLES.DOCTOR);
    const admin = await seed(3, ROLES.ADMIN);
    const firstLogin = await seed(4, ROLES.PATIENT, { mustChangePassword: true });
    const first = await createFixture(0, doctor, patient);
    const second = await createFixture(1, doctor, other);
    await createFixture(2, doctor, patient);
    console.log("Isolated MongoDB test database ready");

    await agent.get("/api/notifications").expect(401);
    await agent.get("/api/notifications").set("Cookie", cookie(patient, 999)).expect(401);
    await agent.get("/api/notifications").set("Cookie", cookie(firstLogin)).expect(403);
    console.log("PASS: JWT, tokenVersion and first-login policy");

    const own = await agent.get("/api/notifications").set("Cookie", cookie(patient)).expect(200);
    assert.equal(own.body.data.notifications.length, 2);
    assert.equal(own.body.data.pagination.total, 2);
    assert.ok(own.body.data.notifications.some(n => n._id === String(first.notifications[0]._id)));
    assert.ok(own.body.data.notifications.every(n => n.recipientId === undefined));
    assert.equal(own.headers["cache-control"], "private, no-store");
    await agent.patch("/api/notifications/invalid-id/read")
      .set("Cookie", cookie(patient)).set("Origin", origin).expect(400);
    await agent.get("/api/notifications?recipientId=" + other._id).set("Cookie", cookie(patient)).expect(400);
    await agent.patch("/api/notifications/" + first.notifications[0]._id + "/read")
      .set("Cookie", cookie(patient)).expect(403);
    await agent.patch("/api/notifications/" + second.notifications[0]._id + "/read")
      .set("Cookie", cookie(patient)).set("Origin", origin).expect(404);
    const readPath = "/api/notifications/" + first.notifications[0]._id + "/read";
    const read = await agent.patch(readPath)
      .set("Cookie", cookie(patient)).set("Origin", origin).expect(200);
    const retry = await agent.patch(readPath)
      .set("Cookie", cookie(patient)).set("Origin", origin).expect(200);
    assert.equal(read.body.data.notification.isRead, true);
    assert.ok(read.body.data.notification.readAt);
    assert.equal(retry.body.data.notification.readAt, read.body.data.notification.readAt);
    const remaining = await agent.get("/api/notifications/unread-count")
      .set("Cookie", cookie(patient)).expect(200);
    assert.equal(remaining.body.data.unreadCount, 1);
    const all = await agent.patch("/api/notifications/read-all")
      .set("Cookie", cookie(patient)).set("Origin", origin).expect(200);
    assert.equal(all.body.data.modifiedCount, 1);
    const count = await agent.get("/api/notifications/unread-count").set("Cookie", cookie(patient)).expect(200);
    assert.equal(count.body.data.unreadCount, 0);
    const otherCount = await agent.get("/api/notifications/unread-count").set("Cookie", cookie(other)).expect(200);
    assert.equal(otherCount.body.data.unreadCount, 1);
    console.log("PASS: recipient ownership and origin protection");

    const pat = await agent.get("/api/audit/patient").set("Cookie", cookie(patient)).expect(200);
    assert.equal(pat.body.data.logs.length, 2);
    assert.ok(pat.body.data.logs.every(log => log.patientId === String(patient._id)));
    await agent.get("/api/audit/admin").set("Cookie", cookie(patient)).expect(403);
    await agent.get("/api/audit/doctor").set("Cookie", cookie(patient)).expect(403);
    await agent.get("/api/audit/patient?patientId=" + other._id).set("Cookie", cookie(patient)).expect(400);
    const doc = await agent.get("/api/audit/doctor").set("Cookie", cookie(doctor)).expect(200);
    assert.equal(doc.body.data.logs.length, 3);
    const adminLogs = await agent.get("/api/audit/admin?patientId=" + patient._id)
      .set("Cookie", cookie(admin)).expect(200);
    assert.equal(adminLogs.body.data.logs.length, 2);
    await User.updateOne({ _id: patient._id }, { $set: { isActive: false } });
    await agent.get("/api/notifications").set("Cookie", cookie(patient)).expect(403);
    console.log("PASS: role scopes and inactive-user protection");
    console.log("PHASE 12 PART B HTTP SMOKE TEST PASSED");
  } catch (error) {
    console.error("PHASE 12 PART B HTTP SMOKE TEST FAILED:", error.message);
    process.exitCode = 1;
  } finally {
    try {
      if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
        await Notification.deleteMany({ eventId: { $in: eventIds } });
        await AuditLog.deleteMany({ eventId: { $in: eventIds } });
        await User.deleteMany({ _id: { $in: ids } });
      }
    } catch (error) {
      console.error("Fixture cleanup failed:", error.message);
      process.exitCode = 1;
    } finally {
      await mongoose.disconnect();
    }
  }
}

if (previousSecret === undefined) delete process.env.JWT_SECRET;
else process.env.JWT_SECRET = previousSecret;