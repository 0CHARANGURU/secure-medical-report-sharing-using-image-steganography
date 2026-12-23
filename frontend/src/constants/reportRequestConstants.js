export const REPORT_REQUEST_STATUS = Object.freeze({
    PENDING: "PENDING",
    REJECTED: "REJECTED",
    CANCELLED: "CANCELLED",
    AWAITING_CONSENT: "AWAITING_CONSENT",
    APPROVED: "APPROVED",
    DENIED: "DENIED",
    REVOKED: "REVOKED",
    EXPIRED: "EXPIRED",
    EMERGENCY_GRANTED: "EMERGENCY_GRANTED",
});

export const REPORT_REQUEST_STATUS_VALUES =
    Object.values(REPORT_REQUEST_STATUS);

export const REPORT_REQUEST_STATUS_LABELS = {
    PENDING: "Pending",
    REJECTED: "Rejected",
    CANCELLED: "Cancelled",
    AWAITING_CONSENT: "Awaiting Patient Consent",
    APPROVED: "Approved",
    DENIED: "Denied",
    REVOKED: "Revoked",
    EXPIRED: "Expired",
    EMERGENCY_GRANTED: "Emergency granted",
};

export const REPORT_REQUEST_STATUS_COLORS = {
    PENDING: "warning",
    REJECTED: "danger",
    CANCELLED: "secondary",
    AWAITING_CONSENT: "info",
    APPROVED: "success",
    DENIED: "danger",
    REVOKED: "dark",
    EXPIRED: "secondary"
};

export const REPORT_REQUEST_LIMITS = Object.freeze({
    PURPOSE_MIN_LENGTH: 10,
    PURPOSE_MAX_LENGTH: 1000,
    RESPONSE_MAX_LENGTH: 500
});

export const REPORT_REQUEST_PATHS = Object.freeze({
    CREATE: "/doctor/report-requests/create",
    SENT: "/doctor/report-requests/sent",
    RECEIVED: "/doctor/report-requests/received",
    DETAILS: "/doctor/report-requests"
});