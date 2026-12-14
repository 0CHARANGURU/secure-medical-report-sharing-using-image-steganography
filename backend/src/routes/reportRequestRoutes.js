import express from "express";

import { authenticate } from "../middleware/authMiddleware.js";

import { authorize } from "../middleware/roleMiddleware.js";

import { ROLES } from "../constants/roles.js";

import {
    createReportRequest,
    getSentReportRequests,
    getReceivedReportRequests,
    getReportRequestDetails,
    getEligibleReports,
    acceptReportRequest,
    rejectReportRequest,
    cancelReportRequest
} from "../controllers/reportRequestController.js";

import {
    createReportRequestValidator,
    reportRequestIdValidator,
    acceptReportRequestValidator,
    rejectReportRequestValidator,
    listReportRequestValidator,
    validateReportRequest
} from "../validators/reportRequestValidator.js";

const router = express.Router();

// Authentication and Authorization

router.use(authenticate);

router.use(authorize(ROLES.DOCTOR));

// Create report request

router.post(
    "/",
    createReportRequestValidator,
    validateReportRequest,
    createReportRequest
);

// Get sent requests

router.get(
    "/sent",
    listReportRequestValidator,
    validateReportRequest,
    getSentReportRequests
);

// Get received requests

router.get(
    "/received",
    listReportRequestValidator,
    validateReportRequest,
    getReceivedReportRequests
);

// Get eligible medical reports

router.get(
    "/:requestId/reports",
    reportRequestIdValidator,
    validateReportRequest,
    getEligibleReports
);

// Get individual request details

router.get(
    "/:requestId",
    reportRequestIdValidator,
    validateReportRequest,
    getReportRequestDetails
);

// Accept report request

router.patch(
    "/:requestId/accept",
    acceptReportRequestValidator,
    validateReportRequest,
    acceptReportRequest
);

// Reject report request

router.patch(
    "/:requestId/reject",
    rejectReportRequestValidator,
    validateReportRequest,
    rejectReportRequest
);

// Cancel report request

router.patch(
    "/:requestId/cancel",
    reportRequestIdValidator,
    validateReportRequest,
    cancelReportRequest
);

export default router;