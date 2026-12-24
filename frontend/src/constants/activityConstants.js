export const ACTIVITY_ROLES = [
    "admin",
    "doctor",
    "patient"
];

export const NOTIFICATION_TYPES = [
    "ACCOUNT_CREATED",
    "RELATIONSHIP_REQUESTED",
    "RELATIONSHIP_APPROVED",
    "RELATIONSHIP_REJECTED",
    "RELATIONSHIP_REVOKED",
    "REPORT_UPLOADED",
    "REPORT_REQUESTED",
    "REPORT_REQUEST_ACCEPTED",
    "REPORT_REQUEST_REJECTED",
    "REPORT_REQUEST_CANCELLED",
    "CONSENT_REQUESTED",
    "CONSENT_APPROVED",
    "CONSENT_DENIED",
    "EMERGENCY_GRANTED",
    "EMERGENCY_EXPIRED",
    "ACCESS_REVOKED"
];

export const AUDIT_ACTIONS = [
    "LOGIN",
    "LOGOUT",
    "ACCOUNT_CREATED",
    "PASSWORD_CHANGED",
    "RELATIONSHIP_REQUESTED",
    "RELATIONSHIP_APPROVED",
    "RELATIONSHIP_REJECTED",
    "RELATIONSHIP_REVOKED",
    "REPORT_UPLOADED",
    "REPORT_REQUESTED",
    "REPORT_REQUEST_ACCEPTED",
    "REPORT_REQUEST_REJECTED",
    "REPORT_REQUEST_CANCELLED",
    "CONSENT_REQUESTED",
    "CONSENT_APPROVED",
    "CONSENT_DENIED",
    "REPORT_PREVIEW",
    "REPORT_DOWNLOAD",
    "STEGO_PREVIEW",
    "STEGO_DOWNLOAD",
    "STEGO_VERIFIED",
    "EMERGENCY_GRANTED",
    "EMERGENCY_EXPIRED",
    "ACCESS_REVOKED",
    "ACCESS_DENIED"
];

export const AUDIT_OUTCOMES = [
    "SUCCESS",
    "DENIED",
    "FAILED"
];

export const AUDIT_ACTOR_ROLES = [
    ...ACTIVITY_ROLES,
    "system",
    "anonymous"
];

export const OBJECT_ID_PATTERN =
    /^[a-f0-9]{24}$/i;

const labels = {
    STEGO_PREVIEW: "Steganographic image preview",
    STEGO_DOWNLOAD: "Steganographic image download",
    STEGO_VERIFIED: "Steganographic image integrity verified",
    EMERGENCY_GRANTED: "Emergency access granted",
    EMERGENCY_EXPIRED: "Emergency access expired",
    ACCESS_REVOKED: "Report access revoked",
    CONSENT_DENIED: "Consent denied",
    LOGIN: "Login",
    LOGOUT: "Logout"
};

export function activityLabel(value) {
    if (!value) return "—";

    if (Object.hasOwn(labels, value)) {
        return labels[value];
    }

    const text = String(value)
        .toLowerCase()
        .replaceAll("_", " ");

    return text.charAt(0).toUpperCase() + text.slice(1);
}

export function activityIdentity(auth) {
    const user = auth?.user;

    const id = user?._id || user?.id;

    if (
        !auth?.initialized ||
        !auth?.isAuthenticated ||
        !id ||
        user.mustChangePassword === true ||
        user.isActive === false ||
        !ACTIVITY_ROLES.includes(user.role)
    ) {
        return null;
    }

    return String(id) + ":" + user.role;
}