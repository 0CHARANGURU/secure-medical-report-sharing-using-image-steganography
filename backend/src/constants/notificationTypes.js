
export const NOTIFICATION_TYPES = Object.freeze({
  ACCOUNT_CREATED: "ACCOUNT_CREATED",

  RELATIONSHIP_REQUESTED: "RELATIONSHIP_REQUESTED",
  RELATIONSHIP_APPROVED: "RELATIONSHIP_APPROVED",
  RELATIONSHIP_REJECTED: "RELATIONSHIP_REJECTED",
  RELATIONSHIP_REVOKED: "RELATIONSHIP_REVOKED",

  REPORT_UPLOADED: "REPORT_UPLOADED",
  REPORT_REQUESTED: "REPORT_REQUESTED",
  REPORT_REQUEST_ACCEPTED: "REPORT_REQUEST_ACCEPTED",
  REPORT_REQUEST_REJECTED: "REPORT_REQUEST_REJECTED",
  REPORT_REQUEST_CANCELLED: "REPORT_REQUEST_CANCELLED",

  CONSENT_REQUESTED: "CONSENT_REQUESTED",
  CONSENT_APPROVED: "CONSENT_APPROVED",
  CONSENT_DENIED: "CONSENT_DENIED",

  EMERGENCY_GRANTED: "EMERGENCY_GRANTED",
  EMERGENCY_EXPIRED: "EMERGENCY_EXPIRED",

  ACCESS_REVOKED: "ACCESS_REVOKED",
});

const messages = {
  ACCOUNT_CREATED: [
    "Account created",
    "Your account has been created.",
  ],

  RELATIONSHIP_REQUESTED: [
    "Relationship request",
    "A new doctor-patient relationship request is available.",
  ],

  RELATIONSHIP_APPROVED: [
    "Relationship approved",
    "A doctor-patient relationship request has been approved.",
  ],

  RELATIONSHIP_REJECTED: [
    "Relationship rejected",
    "A doctor-patient relationship request has been rejected.",
  ],

  RELATIONSHIP_REVOKED: [
    "Relationship revoked",
    "A doctor-patient relationship has been revoked.",
  ],

  REPORT_UPLOADED: [
    "New medical report",
    "A medical report is available in your portal.",
  ],

  REPORT_REQUESTED: [
    "Medical report request",
    "A medical report request has been submitted.",
  ],

  REPORT_REQUEST_ACCEPTED: [
    "Report request accepted",
    "A medical report request has been accepted.",
  ],

  REPORT_REQUEST_REJECTED: [
    "Report request rejected",
    "A medical report request has been rejected.",
  ],

  REPORT_REQUEST_CANCELLED: [
    "Report request cancelled",
    "A medical report request has been cancelled.",
  ],

  CONSENT_REQUESTED: [
    "Consent requested",
    "A report-sharing consent request requires your attention.",
  ],

  CONSENT_APPROVED: [
    "Consent approved",
    "A report-sharing consent request has been approved.",
  ],

  CONSENT_DENIED: [
    "Consent denied",
    "A report-sharing consent request has been denied.",
  ],

  EMERGENCY_GRANTED: [
    "Emergency access granted",
    "Temporary emergency report access has been granted.",
  ],

  EMERGENCY_EXPIRED: [
    "Emergency access expired",
    "Temporary emergency report access has expired.",
  ],

  ACCESS_REVOKED: [
    "Access revoked",
    "Shared medical report access has been revoked.",
  ],
};

export function getNotificationContent(type) {
  if (!Object.hasOwn(messages, type)) {
    throw new TypeError("Invalid notification type");
  }

  const [title, message] = messages[type];

  return { title, message };
}
    