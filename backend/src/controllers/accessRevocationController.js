import ApiError from "../utils/ApiError.js";
import { ROLES } from "../constants/roles.js";
import { getActiveActor } from "../services/accessService.js";
import {
  getPatientAccessGrants,
  revokeNormalReportAccess,
} from "../services/accessRevocationService.js";
import {
  notifyDoctorsOfRevocation,
} from "../services/accessRevocationNotificationService.js";

const patientIdFromSession = async (req) => {
  const patient = await getActiveActor(req.user);
  if (patient.role !== ROLES.PATIENT) {
    throw new ApiError(403, "Only patients can manage report access");
  }
  return patient._id;
};

export const listPatientAccessGrants = async (req, res, next) => {
  try {
    const result = await getPatientAccessGrants(await patientIdFromSession(req), {
      page: req.query.page,
      limit: req.query.limit,
    });
    return res.status(200).json({
      success: true,
      message: "Report access history retrieved",
      ...result,
    });
  } catch (error) { next(error); }
};

export const revokeNormalAccess = async (req, res, next) => {
  try {
    const request = await revokeNormalReportAccess(
      await patientIdFromSession(req),
      req.params.requestId,
      req.body.reason,
    );

    // Do not undo revocation or report failure merely because email fails.
    let notification;
    try {
      const result = await notifyDoctorsOfRevocation(request);
      notification = {
        status: result.failed || result.skipped
          ? (result.sent ? "partial" : "unavailable")
          : (result.sent ? "submitted" : "unavailable"),
      };
    } catch {
      notification = { status: "unavailable" };
    }

    return res.status(200).json({
      success: true,
      message: "Report access revoked successfully",
      data: request,
      notification,
    });
  } catch (error) { next(error); }
};