import { recordCommittedActivity } from "../services/activityEventService.js";
import { AUDIT_ACTIONS, AUDIT_OUTCOMES } from "../constants/auditActions.js";
import { ROLES } from "../constants/roles.js";
export const errorMiddleware = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  // Only protected report workflows; no raw URLs, reasons, tokens or body.
  const protectedWorkflow = /^\/api\/(reports|requests|consents|emergencies|access-grants)(\/|\?|$)/.test(req.originalUrl || "");
  if (protectedWorkflow && [401, 403].includes(statusCode)) {
    const authenticated = !!req.user?._id && Object.values(ROLES).includes(req.user.role);
    void recordCommittedActivity({
      audit: {
        actorId: authenticated ? req.user._id : null,
        actorRole: authenticated ? req.user.role : "anonymous",
        action: AUDIT_ACTIONS.ACCESS_DENIED, outcome: AUDIT_OUTCOMES.DENIED,
        reasonCode: statusCode === 401 ? "AUTH_REQUIRED" : "FORBIDDEN",
      },
    }).catch(() => console.error("[Activity] Denial audit failed"));
  }

  if (statusCode != 401) {
    console.error("Error Name:", err.name);
    console.error("Error Message:", err.message);
    console.error("Error Stack:", err.stack);
  }

  res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? "Internal server error" : err.message,
  });
};
