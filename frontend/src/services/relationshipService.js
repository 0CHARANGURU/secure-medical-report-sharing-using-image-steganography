import api from "./api.js";

// ======================================================
// DOCTOR OPERATIONS
// ======================================================

export const sendRelationshipRequest = async (data) => {
    const response = await api.post(
        "/relationships/request",
        data
    );

    return response.data;
};

export const getSentRequests = async (params = {}) => {
    const response = await api.get(
        "/relationships/sent",
        { params }
    );

    return response.data;
};

export const getMyPatients = async (params = {}) => {
    const response = await api.get(
        "/relationships/my-patients",
        { params }
    );

    return response.data;
};

// ======================================================
// PATIENT OPERATIONS
// ======================================================

export const getReceivedRequests = async (params = {}) => {
    const response = await api.get(
        "/relationships/received",
        { params }
    );

    return response.data;
};

export const approveRelationship = async ({
    id,
    requestVersion
}) => {
    const response = await api.patch(
        `/relationships/${id}/approve`,
        { requestVersion }
    );

    return response.data;
};

export const rejectRelationship = async ({
    id,
    requestVersion
}) => {
    const response = await api.patch(
        `/relationships/${id}/reject`,
        { requestVersion }
    );

    return response.data;
};

export const revokeRelationship = async ({
    id,
    requestVersion
}) => {
    const response = await api.patch(
        `/relationships/${id}/revoke`,
        { requestVersion }
    );

    return response.data;
};

export const getMyDoctors = async (params = {}) => {
    const response = await api.get(
        "/relationships/my-doctors",
        { params }
    );

    return response.data;
};