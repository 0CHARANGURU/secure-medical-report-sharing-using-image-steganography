import express from "express";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";
import {
  validateConsentRequestId,
  validateSharedReportIds,
  validateConsentDecision,
} from "../validators/consentValidator.js";
import {
  pendingConsents,
  consentHistory,
  consentDetails,
  approve,
  deny,
  sharedReports,
  sharedReportDetails,
  previewSharedReport,
  downloadSharedReport,
  previewSharedStegoImage,
} from "../controllers/consentController.js";

const router = express.Router();

router.use((req, res, next) => {
  res.set("Cache-Control", "private, no-store, max-age=0");
  next();
});

router.use(authenticate);

// Static routes before /:requestId.
router.get("/pending", authorize("patient"), pendingConsents);
router.get("/history", authorize("patient"), consentHistory);
router.get("/shared-reports", authorize("doctor"), sharedReports);

router.get(
  "/shared-reports/:requestId/:reportId/preview",
  authorize("doctor"), validateSharedReportIds, previewSharedReport,
);
router.get(
  "/shared-reports/:requestId/:reportId/download",
  authorize("doctor"), validateSharedReportIds, downloadSharedReport,
);
router.get(
  "/shared-reports/:requestId/:reportId/stego/preview",
  authorize("doctor"),
  validateSharedReportIds,
  previewSharedStegoImage,
);
router.get(
  "/shared-reports/:requestId",
  authorize("doctor"), validateConsentRequestId, sharedReportDetails,
);

router.get(
  "/:requestId",
  authorize("patient"), validateConsentRequestId, consentDetails,
);
router.patch(
  "/:requestId/approve",
  authorize("patient"), validateConsentRequestId,
  validateConsentDecision, approve,
);
router.patch(
  "/:requestId/deny",
  authorize("patient"), validateConsentRequestId,
  validateConsentDecision, deny,
);

export default router;