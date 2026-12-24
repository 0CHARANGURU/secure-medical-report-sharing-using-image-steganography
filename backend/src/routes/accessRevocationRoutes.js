import express from "express";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";
import { ROLES } from "../constants/roles.js";
import {
  validateAccessGrantQuery,
  validateRevocationRequest,
} from "../validators/accessRevocationValidator.js";
import {
  listPatientAccessGrants,
  revokeNormalAccess,
} from "../controllers/accessRevocationController.js";

const router = express.Router();

router.use((req, res, next) => {
  res.set("Cache-Control", "private, no-store, max-age=0");
  next();
});
router.use(authenticate);
router.use(authorize(ROLES.PATIENT));

router.get("/", validateAccessGrantQuery, listPatientAccessGrants);
router.patch("/:requestId/revoke", validateRevocationRequest, revokeNormalAccess);

export default router;