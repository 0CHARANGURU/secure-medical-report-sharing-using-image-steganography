import { Router } from "express";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";
import { requireActiveUser } from "../middleware/activeUserMiddleware.js";
import { requirePasswordChanged } from "../middleware/passwordChangeMiddleware.js";
import { requireActivityActor } from "../middleware/activityAccessMiddleware.js";
import { ROLES } from "../constants/roles.js";
import {
  getAdminAuditLogs,
  getPatientAuditLogs,
  getDoctorAuditLogs,
} from "../controllers/activityController.js";

const router = Router();
router.use(authenticate, requireActiveUser, requirePasswordChanged, requireActivityActor);

router.get("/admin", authorize(ROLES.ADMIN), getAdminAuditLogs);
router.get("/patient", authorize(ROLES.PATIENT), getPatientAuditLogs);
router.get("/doctor", authorize(ROLES.DOCTOR), getDoctorAuditLogs);

export default router;
