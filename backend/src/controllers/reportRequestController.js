import * as reportRequestService from "../services/reportRequestService.js";

// ========================================
// 1. CREATE REPORT REQUEST
// ========================================

export const createReportRequest = async (
  req,
  res,
  next
) => {
  try {
    const doctorId = req.user._id;

    const {
      recipientDoctorId,
      patientId,
      purpose,
    } = req.body;

    const request =
      await reportRequestService.createReportRequest(
        doctorId,
        {
          recipientDoctorId,
          patientId,
          purpose,
        }
      );

    return res.status(201).json({
      success: true,

      message: "Report request sent successfully",

      data: request,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// 2. GET SENT REPORT REQUESTS
// ========================================

export const getSentReportRequests = async (
  req,
  res,
  next
) => {
  try {
    const doctorId = req.user._id;

    const {
      status,
      page = 1,
      limit = 10,
    } = req.query;

    const result =
      await reportRequestService.getSentReportRequests(
        doctorId,
        {
          status,
          page: Number(page),
          limit: Number(limit),
        }
      );

    return res.status(200).json({
      success: true,

      message: "Sent requests fetched successfully",

      data: result.requests,

      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// 3. GET RECEIVED REPORT REQUESTS
// ========================================

export const getReceivedReportRequests = async (
  req,
  res,
  next
) => {
  try {
    const doctorId = req.user._id;

    const {
      status,
      page = 1,
      limit = 10,
    } = req.query;

    const result =
      await reportRequestService.getReceivedReportRequests(
        doctorId,
        {
          status,
          page: Number(page),
          limit: Number(limit),
        }
      );

    return res.status(200).json({
      success: true,

      message: "Received requests fetched successfully",

      data: result.requests,

      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// 4. GET INDIVIDUAL REQUEST DETAILS
// ========================================

export const getReportRequestDetails = async (
  req,
  res,
  next
) => {
  try {
    const doctorId = req.user._id;

    const { requestId } = req.params;

    const request =
      await reportRequestService.getReportRequestDetails(
        doctorId,
        requestId
      );

    return res.status(200).json({
      success: true,

      message: "Report request fetched successfully",

      data: request,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// 5. GET ELIGIBLE REPORTS
// ========================================

export const getEligibleReports = async (
  req,
  res,
  next
) => {
  try {
    const doctorId = req.user._id;

    const { requestId } = req.params;

    const reports =
      await reportRequestService.getEligibleReports(
        doctorId,
        requestId
      );

    return res.status(200).json({
      success: true,

      message: "Eligible reports fetched successfully",

      count: reports.length,

      data: reports,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// 6. ACCEPT REPORT REQUEST
// ========================================

export const acceptReportRequest = async (
  req,
  res,
  next
) => {
  try {
    const doctorId = req.user._id;

    const { requestId } = req.params;

    const {
      reportId,
      responseMessage = "",
    } = req.body;

    const request =
      await reportRequestService.acceptReportRequest(
        doctorId,
        requestId,
        {
          reportId,
          responseMessage,
        }
      );

    return res.status(200).json({
      success: true,

      message:
        "Request accepted. Awaiting patient consent",

      data: request,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// 7. REJECT REPORT REQUEST
// ========================================

export const rejectReportRequest = async (
  req,
  res,
  next
) => {
  try {
    const doctorId = req.user._id;

    const { requestId } = req.params;

    const { responseMessage } = req.body;

    const request =
      await reportRequestService.rejectReportRequest(
        doctorId,
        requestId,
        responseMessage
      );

    return res.status(200).json({
      success: true,

      message: "Report request rejected successfully",

      data: request,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// 8. CANCEL REPORT REQUEST
// ========================================

export const cancelReportRequest = async (
  req,
  res,
  next
) => {
  try {
    const doctorId = req.user._id;

    const { requestId } = req.params;

    const request =
      await reportRequestService.cancelReportRequest(
        doctorId,
        requestId
      );

    return res.status(200).json({
      success: true,

      message: "Report request cancelled successfully",

      data: request,
    });
  } catch (error) {
    next(error);
  }
};