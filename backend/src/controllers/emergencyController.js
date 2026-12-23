import {
  getEmergencyHistory,
  getEmergencyDetails,
  markEmergencyNotificationRead,
  cancelEmergencyAccess,
} from "../services/emergencyPatientService.js";

import ApiError from "../utils/ApiError.js";

// ==========================================
// 1. PATIENT EMERGENCY HISTORY
// ==========================================

export const history = async (
  req,
  res,
  next
) => {
  try {
    const result = await getEmergencyHistory({
      actor: req.user,

      page: req.query.page,

      limit: req.query.limit,
    });

    res.status(200).json({
      success: true,

      message:
        "Emergency history retrieved successfully",

      ...result,
    });

  } catch (error) {
    next(error);
  }
};

// ==========================================
// 2. UNREAD EMERGENCY NOTIFICATIONS
// ==========================================

export const notifications = async (
  req,
  res,
  next
) => {
  try {
    const result = await getEmergencyHistory({
      actor: req.user,

      page: req.query.page,

      limit: req.query.limit,

      unreadOnly: true,
    });

    res.status(200).json({
      success: true,

      message:
        "Emergency notifications retrieved successfully",

      ...result,
    });

  } catch (error) {
    next(error);
  }
};

// ==========================================
// 3. EMERGENCY DETAILS
// ==========================================

export const details = async (
  req,
  res,
  next
) => {
  try {
    const result = await getEmergencyDetails({
      actor: req.user,

      requestId: req.params.requestId,
    });

    res.status(200).json({
      success: true,

      data: result,
    });

  } catch (error) {
    next(error);
  }
};

// ==========================================
// 4. MARK NOTIFICATION AS READ
// ==========================================

export const markRead = async (
  req,
  res,
  next
) => {
  try {
    const result =
      await markEmergencyNotificationRead({
        actor: req.user,

        requestId: req.params.requestId,
      });

    res.status(200).json({
      success: true,

      message: "Notification marked as read",

      data: result,
    });

  } catch (error) {
    next(error);
  }
};

// ==========================================
// 5. CANCEL EMERGENCY ACCESS
// ==========================================

export const cancel = async (
  req,
  res,
  next
) => {
  try {
    const body = req.body ?? {};

    if (
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      throw new ApiError(
        400,
        "Invalid request body"
      );
    }

    const allowedFields = [
      "reason",
      "flagForReview",
    ];

    if (
      Object.keys(body).some(
        (key) => !allowedFields.includes(key)
      )
    ) {
      throw new ApiError(
        400,
        "Invalid cancellation request fields"
      );
    }

    const result = await cancelEmergencyAccess({
      actor: req.user,

      requestId: req.params.requestId,

      reason: body.reason,

      flagForReview: body.flagForReview,
    });

    res.status(200).json({
      success: true,

      message:
        "Emergency access cancelled successfully",

      data: result,
    });

  } catch (error) {
    next(error);
  }
};