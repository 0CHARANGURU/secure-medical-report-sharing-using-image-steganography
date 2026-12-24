
import assert from "node:assert/strict";

import { randomUUID } from "node:crypto";

import mongoose from "mongoose";

import AuditLog from "../models/AuditLog.js";

import Notification from "../models/Notification.js";

import {
  AUDIT_ACTIONS,
  AUDIT_OUTCOMES,
  AUDIT_ACTOR_ROLES,
  AUDIT_REASON_CODES,
} from "../constants/auditActions.js";

import {
  NOTIFICATION_TYPES,
} from "../constants/notificationTypes.js";

import {
  recordAudit,
} from "../services/auditService.js";

import {
  createNotification,
  serializeNotification,
} from "../services/notificationService.js";

import {
  activityNotificationEmail,
} from "../templates/emails/activityNotification.js";

const uri = process.env.PHASE12_TEST_MONGO_URI;

const databaseName = "phase12_activity_test";

if (!uri) {
  console.error(
    "Set PHASE12_TEST_MONGO_URI to a local test MongoDB server."
  );

  process.exitCode = 1;
} else {
  const actorId = new mongoose.Types.ObjectId();

  const patientId = new mongoose.Types.ObjectId();

  const doctorId = new mongoose.Types.ObjectId();

  const reportId = new mongoose.Types.ObjectId();

  const requestId = new mongoose.Types.ObjectId();

  const eventId = randomUUID();

  const anonymousEventId = randomUUID();

  const systemEventId = randomUUID();

  const allEventIds = [
    eventId,
    anonymousEventId,
    systemEventId,
  ];

  try {
    console.log("\n===================================");

    console.log("PHASE 12 - PART A SMOKE TEST");

    console.log("===================================\n");

    // Connect to an isolated test database.

    await mongoose.connect(uri, {
      dbName: databaseName,

      serverSelectionTimeoutMS: 5000,
    });

    assert.equal(
      mongoose.connection.name,
      databaseName
    );

    await AuditLog.createIndexes();

    await Notification.createIndexes();

    console.log("Test database connected");

    console.log("AuditLog indexes initialized");

    console.log("Notification indexes initialized");

    // ==========================
    // TEST 1 - AUDIT LOG
    // ==========================

    console.log("\nTEST 1 - Audit Log Creation");

    const event = {
      eventId,

      actorId,

      actorRole: AUDIT_ACTOR_ROLES.DOCTOR,

      action: AUDIT_ACTIONS.REPORT_UPLOADED,

      outcome: AUDIT_OUTCOMES.SUCCESS,

      patientId,

      reportId,

      requestId,
    };

    const audit = await recordAudit(event);

    assert.equal(
      String(audit.patientId),
      String(patientId)
    );

    assert.equal(
      audit.outcome,
      AUDIT_OUTCOMES.SUCCESS
    );

    assert.ok(
      audit.createdAt instanceof Date
    );

    assert.equal(
      audit.updatedAt,
      undefined
    );

    await assert.rejects(
      recordAudit(event),

      (error) => error?.code === 11000
    );

    console.log(
      "PASS: Audit event created successfully"
    );

    console.log(
      "PASS: Duplicate audit event prevented"
    );

    // ==========================
    // TEST 2 - AUDIT VALIDATION
    // ==========================

    console.log("\nTEST 2 - Audit Validation");

    await assert.rejects(
      recordAudit({
        ...event,
        password: "example",
      }),

      /Unsupported/
    );

    await assert.rejects(
      recordAudit({
        ...event,
        actorId: null,
      }),

      /required/
    );

    await assert.rejects(
      recordAudit({
        ...event,
        actorRole: "invalid",
      }),

      /Invalid actorRole/
    );

    await assert.rejects(
      recordAudit({
        ...event,
        reasonCode: "raw-error",
      }),

      /Invalid reasonCode/
    );

    await assert.rejects(
      recordAudit({
        ...event,
        patientId: "invalid",
      }),

      /Invalid patientId/
    );

    console.log(
      "PASS: Unsupported fields rejected"
    );

    console.log(
      "PASS: Invalid actor and identifiers rejected"
    );

    // ==========================
    // TEST 3 - ANONYMOUS ACTOR
    // ==========================

    console.log("\nTEST 3 - Anonymous Activity");

    const denied = await recordAudit({
      eventId: anonymousEventId,

      actorRole: AUDIT_ACTOR_ROLES.ANONYMOUS,

      action: AUDIT_ACTIONS.ACCESS_DENIED,

      outcome: AUDIT_OUTCOMES.DENIED,

      reasonCode: AUDIT_REASON_CODES.AUTH_REQUIRED,
    });

    assert.equal(denied.actorId, null);

    console.log(
      "PASS: Unauthorized activity recorded"
    );

    // ==========================
    // TEST 4 - SYSTEM ACTOR
    // ==========================

    console.log("\nTEST 4 - System Activity");

    const expired = await recordAudit({
      eventId: systemEventId,

      actorRole: AUDIT_ACTOR_ROLES.SYSTEM,

      action: AUDIT_ACTIONS.EMERGENCY_EXPIRED,

      outcome: AUDIT_OUTCOMES.SUCCESS,

      patientId,

      reportId,

      requestId,
    });

    assert.equal(expired.actorId, null);

    console.log(
      "PASS: Emergency expiry event supported"
    );

    // ==========================
    // TEST 5 - NOTIFICATION
    // ==========================

    console.log("\nTEST 5 - Notification Creation");

    const input = {
      eventId,

      recipientId: patientId,

      type: NOTIFICATION_TYPES.REPORT_UPLOADED,

      reportId,

      requestId,
    };

    const copies = await Promise.all([
      createNotification(input),

      createNotification(input),

      createNotification(input),
    ]);

    assert.ok(
      copies.every(
        (doc) =>
          String(doc._id) === String(copies[0]._id)
      )
    );

    assert.equal(
      await Notification.countDocuments({
        recipientId: patientId,

        eventId,
      }),

      1
    );

    console.log(
      "PASS: Notification created successfully"
    );

    console.log(
      "PASS: Duplicate notifications prevented"
    );

    // ==========================
    // TEST 6 - SERIALIZATION
    // ==========================

    console.log("\nTEST 6 - Notification Serialization");

    const view = serializeNotification(copies[0]);

    assert.equal(view.isRead, false);

    assert.equal(
      view.title,
      "New medical report"
    );

    assert.equal(
      view.recipientId,
      undefined
    );

    console.log(
      "PASS: Notification serialization successful"
    );

    // ==========================
    // TEST 7 - READ STATUS
    // ==========================

    console.log("\nTEST 7 - Read Status Preservation");

    const readTime = new Date();

    // Direct update is only for the test fixture.
    // The authenticated read API comes in Part B.

    await Notification.updateOne(
      {
        _id: copies[0]._id,

        recipientId: patientId,
      },

      {
        $set: {
          readAt: readTime,
        },
      }
    );

    const retry = await createNotification(input);

    assert.equal(
      serializeNotification(retry).isRead,

      true
    );

    assert.equal(
      retry.readAt.getTime(),

      readTime.getTime()
    );

    assert.equal(
      retry.createdAt.getTime(),

      copies[0].createdAt.getTime()
    );

    console.log(
      "PASS: Existing notification read status preserved"
    );

    // ==========================
    // TEST 8 - RECIPIENT FILTER
    // ==========================

    console.log("\nTEST 8 - Recipient Filtering");

    const other = await createNotification({
      ...input,

      recipientId: doctorId,
    });

    assert.notEqual(
      String(other._id),

      String(retry._id)
    );

    assert.equal(
      await Notification.countDocuments({
        recipientId: patientId,

        readAt: null,
      }),

      0
    );

    assert.equal(
      await Notification.countDocuments({
        recipientId: doctorId,

        readAt: null,
      }),

      1
    );

    console.log(
      "PASS: Recipient-specific notification filtering"
    );

    // ==========================
    // TEST 9 - VALIDATION
    // ==========================

    console.log("\nTEST 9 - Notification Validation");

    await assert.rejects(
      createNotification({
        ...input,

        title: "user-supplied",
      }),

      /Unsupported/
    );

    await assert.rejects(
      createNotification({
        ...input,

        recipientId: null,
      }),

      /required/
    );

    await assert.rejects(
      createNotification({
        ...input,

        eventId: "invalid",
      }),

      /Invalid eventId/
    );

    await assert.rejects(
      createNotification({
        ...input,

        type: "UNKNOWN",
      }),

      /Invalid type/
    );

    await assert.rejects(
      createNotification({
        ...input,

        reportId: new mongoose.Types.ObjectId(),
      }),

      /scope conflict/
    );

    console.log(
      "PASS: Invalid notification data rejected"
    );

    // ==========================
    // TEST 10 - EMAIL TEMPLATE
    // ==========================

    console.log("\nTEST 10 - Email Template");

    const email = activityNotificationEmail();

    assert.ok(
      email.subject &&
      email.text &&
      email.html
    );

    assert.ok(
      !email.html.includes(String(patientId))
    );

    assert.ok(
      !email.html.includes(String(reportId))
    );

    console.log(
      "PASS: Notification email template validated"
    );

    console.log("\n===================================");

    console.log("PHASE 12 PART A SMOKE TEST PASSED");

    console.log("===================================\n");
  } catch (error) {
    console.error(
      "PHASE 12 PART A SMOKE TEST FAILED:",
      error.message
    );

    process.exitCode = 1;
  } finally {
    try {
      if (
        mongoose.connection.readyState === 1 &&
        mongoose.connection.name === databaseName
      ) {
        // Remove only test records created by this run.

        await Notification.deleteMany({
          eventId: {
            $in: allEventIds,
          },
        });

        await AuditLog.deleteMany({
          eventId: {
            $in: allEventIds,
          },
        });
      }
    } catch (error) {
      console.error(
        "Test fixture cleanup failed:",
        error.message
      );

      process.exitCode = 1;
    } finally {
      await mongoose.disconnect();
    }
  }
}
