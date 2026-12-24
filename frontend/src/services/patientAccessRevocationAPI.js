import api from "./api.js";
import { cancelEmergencyAccessAPI } from "./emergencyService.js";

const objectId = (value) => {
  if (typeof value !== "string" || !/^[a-f0-9]{24}$/i.test(value)) {
    throw new Error("Invalid access request ID");
  }
  return value;
};

export const getPatientAccessGrantsAPI = async ({ page = 1, limit = 10, signal } = {}) => {
  const { data } = await api.get("/access-grants", {
    params: { page, limit }, signal,
  });
  const p = data?.pagination;
  if (data?.success !== true || !Array.isArray(data.requests) ||
      !p || !Number.isInteger(p.page) || p.page !== page ||
      !Number.isInteger(p.limit) || p.limit !== limit ||
      !Number.isInteger(p.total) || p.total < 0 ||
      !Number.isInteger(p.totalPages) || p.totalPages < 0 ||
      data.requests.some(r => !r || typeof r._id !== "string" || !/^[a-f0-9]{24}$/i.test(r._id))) {
    throw new Error("Invalid access history response");
  }
  return { requests: data.requests, pagination: p };
};

export const revokePatientAccessAPI = async ({
  requestId, mode, reason = "", flagForReview = false, signal,
}) => {
  const id = objectId(requestId);
  if (typeof reason !== "string" || reason.trim().length > 500) {
    throw new Error("Revocation reason must be at most 500 characters");
  }
  let response;
  if (mode === "normal") {
    ({ data: response } = await api.patch(
      "/access-grants/" + id + "/revoke",
      { reason: reason.trim() }, { signal },
    ));
  } else if (mode === "emergency") {
    // Reuse the existing Phase 10 endpoint; no duplicate cancellation route.
    response = await cancelEmergencyAccessAPI({
      requestId: id, reason: reason.trim(), flagForReview: flagForReview === true, signal,
    });
  } else {
    throw new Error("Unsupported revocation mode");
  }

  const request = response?.data;
  const validStatus = mode === "normal" ? request?.status === "REVOKED"
    : ["REVOKED", "CANCELLED"].includes(request?.status);
  if (response?.success === false || request?._id !== id || !validStatus ||
      request?.isActive !== false) {
    throw new Error("Revocation result could not be confirmed. Refresh before retrying.");
  }
  const notification = response?.notification?.status;
  return {
    request,
    notification: ["submitted", "partial", "unavailable"].includes(notification)
      ? notification : null,
  };
};

export const getAccessRevocationError = (error) => {
  const message = error?.response?.data?.message;
  return typeof message === "string" ? message
    : error?.response ? "Access request failed"
    : "Unable to confirm the operation. Refresh the access history before retrying.";
};