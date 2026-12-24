
import { randomUUID } from "node:crypto";

import AuditLog from "../models/AuditLog.js";

import {
  AUDIT_ACTIONS,
  AUDIT_ACTOR_ROLES,
  AUDIT_OUTCOMES,
  AUDIT_REASON_CODES,
} from "../constants/auditActions.js";

import {
  assertAllowedKeys,
  asEventId,
  asObjectId,
  assertEnum,
} from "../utils/activityValidation.js";

const allowedKeys = [
  "eventId",
  "actorId",
  "actorRole",
  "action",
  "outcome",
  "patientId",
  "reportId",
  "requestId",
  "targetUserId",
  "reasonCode",
];

// ==========================
// RECORD AUDIT EVENT
// ==========================

export async function recordAudit(
  data,
  { session } = {}
) {
  assertAllowedKeys(data, allowedKeys);

  const eventId = asEventId(
    data.eventId ?? randomUUID()
  );

  const actorRole = assertEnum(
    data.actorRole,
    AUDIT_ACTOR_ROLES,
    "actorRole"
  );

  const isUser = [
    "admin",
    "doctor",
    "patient",
  ].includes(actorRole);

  const actorId = asObjectId(
    data.actorId,
    "actorId",
    isUser
  );

  if (!isUser && actorId !== null) {
    throw new TypeError(
      "Non-user actor must not have an actor ID"
    );
  }

  const payload = {
    eventId,

    actorId,

    actorRole,

    action: assertEnum(
      data.action,
      AUDIT_ACTIONS,
      "action"
    ),

    outcome: assertEnum(
      data.outcome,
      AUDIT_OUTCOMES,
      "outcome"
    ),

    patientId: asObjectId(
      data.patientId,
      "patientId"
    ),

    reportId: asObjectId(
      data.reportId,
      "reportId"
    ),

    requestId: asObjectId(
      data.requestId,
      "requestId"
    ),

    targetUserId: asObjectId(
      data.targetUserId,
      "targetUserId"
    ),

    reasonCode:
      data.reasonCode == null
        ? null
        : assertEnum(
            data.reasonCode,
            AUDIT_REASON_CODES,
            "reasonCode"
          ),
  };

  const auditLog = new AuditLog(payload);

  return auditLog.save({ session });
}
