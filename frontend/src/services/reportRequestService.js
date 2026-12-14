import api from "./api.js";

// ==========================================
// 1. CREATE REPORT REQUEST
// ==========================================

export const createReportRequestAPI = async (
    data,
    signal
) => {

    const response = await api.post(
        "/requests",
        data,
        { signal }
    );

    return response.data;

};

// ==========================================
// 2. GET SENT REQUESTS
// ==========================================

export const getSentReportRequestsAPI = async (
    params = {},
    signal
) => {

    const response = await api.get(
        "/requests/sent",
        { params, signal }
    );

    return response.data;

};

// ==========================================
// 3. GET RECEIVED REQUESTS
// ==========================================

export const getReceivedReportRequestsAPI = async (
    params = {},
    signal
) => {

    const response = await api.get(
        "/requests/received",
        { params, signal }
    );

    return response.data;

};

// ==========================================
// 4. GET REQUEST DETAILS
// ==========================================

export const getReportRequestDetailsAPI = async (
    requestId,
    signal
) => {

    const response = await api.get(
        `/requests/${requestId}`,
        { signal }
    );

    return response.data;

};

// ==========================================
// 5. GET ELIGIBLE MEDICAL REPORTS
// ==========================================

export const getEligibleReportsAPI = async (
    requestId,
    signal
) => {

    const response = await api.get(
        `/requests/${requestId}/reports`,
        { signal }
    );

    return response.data;

};

// ==========================================
// 6. ACCEPT REQUEST
// ==========================================

export const acceptReportRequestAPI = async (
    requestId,
    data,
    signal
) => {

    const response = await api.patch(
        `/requests/${requestId}/accept`,
        data,
        { signal }
    );

    return response.data;

};

// ==========================================
// 7. REJECT REQUEST
// ==========================================

export const rejectReportRequestAPI = async (
    requestId,
    data,
    signal
) => {

    const response = await api.patch(
        `/requests/${requestId}/reject`,
        data,
        { signal }
    );

    return response.data;

};

// ==========================================
// 8. CANCEL REQUEST
// ==========================================

export const cancelReportRequestAPI = async (
    requestId,
    signal
) => {

    const response = await api.patch(
        `/requests/${requestId}/cancel`,
        {},
        { signal }
    );

    return response.data;

};