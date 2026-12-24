import { randomUUID } from "node:crypto";
import { recordAudit } from "./auditService.js";
import { createNotification } from "./notificationService.js";
import { AUDIT_ACTIONS, AUDIT_OUTCOMES } from "../constants/auditActions.js";
import { NOTIFICATION_TYPES } from "../constants/notificationTypes.js";

// Internal-only event writer. Never call with req.body or client-selected recipients.
// Pass a stable eventId for the same operation if the caller has a durable event ID.
// When a transaction is already used, pass its session and do not send email inside it.
export async function recordActivity({
  audit,
  notifications = [],
}, { session } = {}) {
  const eventId = audit.eventId ?? randomUUID();

  const log = await recordAudit({ ...audit, eventId }, { session });

  const created = [];
  // Sequential rather than Promise.all: compatible with a MongoDB transaction.
  for (const notification of notifications) {
    created.push(await createNotification({
      eventId,
      recipientId: notification.recipientId,
      type: notification.type,
      reportId: audit.reportId ?? null,
      requestId: audit.requestId ?? null,
    }, { session }));
  }

  return { eventId, log, notifications: created };
}

// Prototype policy for a business operation that has ALREADY committed:
// do not claim a successful mutation failed solely because activity persistence failed.
// Alert visibly instead, returning a structured result for the caller to monitor.
// This is NOT a durable retry queue or a guarantee against missing audit entries.
export async function recordCommittedActivity({ audit, notifications = [] }) {
  const eventId = audit.eventId ?? randomUUID();
  let auditRecorded = false;
  let notificationCount = 0;
  try {
    await recordAudit({ ...audit, eventId });
    auditRecorded = true;
  } catch {
    console.error("[Activity] Audit persistence failed", { eventId });
    return { eventId, ok: false, auditRecorded, notificationCount };
  }

  for (const notification of notifications) {
    try {
      await createNotification({
        eventId,
        recipientId: notification.recipientId,
        type: notification.type,
        reportId: audit.reportId ?? null,
        requestId: audit.requestId ?? null,
      });
      notificationCount += 1;
      // Email only after a new domain transition and a stored in-app notification.
      // Existing specialized credential/revocation emails are not duplicated.
      if (notification.email === true &&
          process.env.PHASE12_ACTIVITY_EMAIL_ENABLED === "true") {
        void import("./activityEmailService.js")
          .then(({ sendGenericActivityEmail }) =>
            sendGenericActivityEmail(notification.recipientId))
          .catch(() => console.error("[Activity] Generic email failed"));
      }
    } catch {
      console.error("[Activity] Notification persistence failed", { eventId });
    }
  }

  return {
    eventId,
    ok: notificationCount === notifications.length,
    auditRecorded,
    notificationCount,
  };
}

// Convert an unpopulated MongoDB reference or a populated document to its ID.
const idOf = (value) => value?._id ?? value ?? null;

// Internal business-event builders. Call only after successful conditional writes.
export async function recordRelationshipActivity(action, relationship, actorId, actorRole) {
  const patientId = idOf(relationship.patient);
  const doctorId = idOf(relationship.doctor);
  const recipientId = actorRole === "doctor" ? patientId : doctorId;
  return recordCommittedActivity({
    audit: {
      actorId, actorRole, action, outcome: AUDIT_OUTCOMES.SUCCESS,
      patientId, targetUserId: recipientId,
    },
    notifications: [{ recipientId, type: action, email: true }],
  });
}

export async function recordRequestActivity(action, request, actorId, actorRole, recipients = [], email = true) {
  const ids = [...new Set(recipients.map(idOf).filter(Boolean).map(String))];
  return recordCommittedActivity({
    audit: {
      actorId: actorId ?? null, actorRole, action,
      outcome: AUDIT_OUTCOMES.SUCCESS,
      patientId: idOf(request.patientId),
      reportId: idOf(request.reportId),
      requestId: idOf(request),
    },
    notifications: ids
      .filter(() => Object.values(NOTIFICATION_TYPES).includes(action))
      .map((recipientId) => ({ recipientId, type: action, email })),
  });
}

// Register before res.end(). SUCCESS means server finished the response;
// it does not prove the client saved or opened a file.
export function auditFileResponse(res, actor, context, action, verified = false) {
  if (!context || !actor?._id || res.req?.method === "HEAD") return;
  const safeContext = {
    actorId: actor._id, actorRole: actor.role,
    patientId: context.patientId,
    reportId: context.reportId,
    requestId: context.requestId ?? null,
    outcome: AUDIT_OUTCOMES.SUCCESS,
  };
  res.once("finish", () => {
    if (res.statusCode < 200 || res.statusCode >= 300) return;
    void (async () => {
      await recordCommittedActivity({ audit: { ...safeContext, action } });
      if (verified) {
        await recordCommittedActivity({
          audit: { ...safeContext, action: AUDIT_ACTIONS.STEGO_VERIFIED },
        });
      }
    })().catch(() => console.error("[Activity] File audit failed"));
  });
}
