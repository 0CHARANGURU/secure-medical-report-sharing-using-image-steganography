import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import AuditLog from "../models/AuditLog.js";
import Notification from "../models/Notification.js";
import { ROLES } from "../constants/roles.js";
import { AUDIT_ACTIONS, AUDIT_OUTCOMES } from "../constants/auditActions.js";
import { NOTIFICATION_TYPES } from "../constants/notificationTypes.js";
import { recordActivity } from "../services/activityEventService.js";
import {
  listNotifications, getUnreadCount, markNotificationRead,
  markAllNotificationsRead, listAuditLogs,
} from "../services/activityReadService.js";

const uri = process.env.PHASE12_TEST_MONGO_URI;
const dbName = "phase12_activity_test";
const oid = () => new mongoose.Types.ObjectId();
const patient1 = { _id: oid(), role: ROLES.PATIENT };
const patient2 = { _id: oid(), role: ROLES.PATIENT };
const doctor1 = { _id: oid(), role: ROLES.DOCTOR };
const doctor2 = { _id: oid(), role: ROLES.DOCTOR };
const admin = { _id: oid(), role: ROLES.ADMIN };
const eventIds = [randomUUID(), randomUUID(), randomUUID()];
const reports = [oid(), oid(), oid()];

async function seed(index, patient, doctor) {
  return recordActivity({
    audit: {
      eventId: eventIds[index],
      actorId: doctor._id,
      actorRole: ROLES.DOCTOR,
      action: AUDIT_ACTIONS.REPORT_UPLOADED,
      outcome: AUDIT_OUTCOMES.SUCCESS,
      patientId: patient._id,
      reportId: reports[index],
    },
    notifications: [
      { recipientId: patient._id, type: NOTIFICATION_TYPES.REPORT_UPLOADED },
    ],
  });
}

if (!uri) {
  console.error("Set PHASE12_TEST_MONGO_URI to your local TEST MongoDB URI.");
  process.exitCode = 1;
} else {
  try {
    await mongoose.connect(uri, {
      dbName,
      serverSelectionTimeoutMS: 5000,
    });
    assert.equal(mongoose.connection.name, dbName);
    await AuditLog.createIndexes();
    await Notification.createIndexes();

    const first = await seed(0, patient1, doctor1);
    const second = await seed(1, patient2, doctor2);
    const third = await seed(2, patient1, doctor2);

    assert.equal((await getUnreadCount(patient1)).unreadCount, 2);
    assert.equal((await getUnreadCount(patient2)).unreadCount, 1);
    const page = await listNotifications(patient1, { page: "1", limit: "1" });
    assert.equal(page.notifications.length, 1);
    assert.equal(page.pagination.total, 2);
    assert.equal(page.pagination.totalPages, 2);
    assert.ok(page.notifications[0].title);
    console.log("PASS: recipient isolation, counts, pagination");

    await assert.rejects(
      markNotificationRead(patient1, String(second.notifications[0]._id)),
      /Notification not found/
    );
    assert.equal((await getUnreadCount(patient2)).unreadCount, 1);

    const item = String(first.notifications[0]._id);
    const read = await markNotificationRead(patient1, item);
    const retry = await markNotificationRead(patient1, item);
    assert.equal(read.notification.isRead, true);
    assert.equal(+read.notification.readAt, +retry.notification.readAt);
    assert.equal((await getUnreadCount(patient1)).unreadCount, 1);

    assert.equal((await markAllNotificationsRead(patient1)).modifiedCount, 1);
    assert.equal((await markAllNotificationsRead(patient1)).modifiedCount, 0);
    assert.equal((await getUnreadCount(patient2)).unreadCount, 1);
    assert.equal((await getUnreadCount(patient1)).unreadCount, 0);
    console.log("PASS: ownership and idempotent read operations");

    const patient = await listAuditLogs(patient1, ROLES.PATIENT);
    assert.equal(patient.logs.length, 2);
    assert.ok(patient.logs.every((log) => String(log.patientId) === String(patient1._id)));
    assert.equal(patient.logs[0].targetUserId, undefined);
    const doctor = await listAuditLogs(doctor1, ROLES.DOCTOR);
    assert.equal(doctor.logs.length, 1);
    assert.equal(String(doctor.logs[0].actorId), String(doctor1._id));
    const all = await listAuditLogs(admin, ROLES.ADMIN, {
      patientId: String(patient1._id),
      action: AUDIT_ACTIONS.REPORT_UPLOADED,
    });
    assert.equal(all.logs.length, 2);
    assert.ok(all.logs.every((log) => log.eventId));
    const hidden = await listAuditLogs(patient1, ROLES.PATIENT, {
      reportId: String(reports[1]),
    });
    assert.equal(hidden.logs.length, 0);
    console.log("PASS: admin, doctor and patient audit scope");

    await assert.rejects(listAuditLogs(patient1, ROLES.ADMIN), /Access forbidden/);
    await assert.rejects(listAuditLogs(doctor1, ROLES.PATIENT), /Access forbidden/);
    await assert.rejects(listAuditLogs(patient1, ROLES.PATIENT, { patientId: String(patient2._id) }), /Invalid query/);
    await assert.rejects(listNotifications(patient1, { recipientId: String(patient2._id) }), /Invalid query/);
    await assert.rejects(listNotifications(patient1, { unread: { $ne: null } }), /Invalid query/);
    await assert.rejects(listNotifications(patient1, { limit: "9999" }), /Invalid limit/);
    await assert.rejects(listAuditLogs(admin, ROLES.ADMIN, { from: "2026-02-30" }), /Invalid from date/);
    await assert.rejects(markNotificationRead(patient1, "bad-id"), /Invalid notification ID/);
    console.log("PASS: cross-role access and malicious filters rejected");

    assert.ok(third.log.eventId);
    console.log("PHASE 12 PART B QUERY SERVICE SMOKE TEST PASSED");
  } catch (error) {
    console.error("PHASE 12 PART B QUERY TEST FAILED:", error.message);
    process.exitCode = 1;
  } finally {
    try {
      if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
        await Notification.deleteMany({ eventId: { $in: eventIds } });
        await AuditLog.deleteMany({ eventId: { $in: eventIds } });
      }
    } catch (error) {
      console.error("Fixture cleanup failed:", error.message);
      process.exitCode = 1;
    } finally {
      await mongoose.disconnect();
    }
  }
}
