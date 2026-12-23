import api from "./api.js";
import { getConsentError } from "./consentService.js";

const base = "/emergencies";
const id = (value) => {
  if (typeof value !== "string" || !/^[a-f0-9]{24}$/i.test(value)) {
    throw new Error("Invalid request ID");
  }
  return value;
};

const list = (path, { page = 1, limit = 10, signal } = {}) =>
  api.get(base + path, { params: { page, limit }, signal }).then(r => r.data);

export const getEmergencyHistoryAPI = (options) => list("/history", options);
export const getEmergencyNotificationsAPI = (options) => list("/notifications", options);
export const getEmergencyDetailsAPI = (requestId, signal) =>
  api.get(base + "/" + id(requestId), { signal }).then(r => r.data);
export const markEmergencyReadAPI = (requestId, signal) =>
  api.patch(base + "/" + id(requestId) + "/read", {}, { signal }).then(r => r.data);
export const cancelEmergencyAccessAPI = ({ requestId, reason = "", flagForReview = false, signal }) =>
  api.patch(base + "/" + id(requestId) + "/cancel", { reason, flagForReview }, { signal }).then(r => r.data);

export const getEmergencyError = (error) => getConsentError(error, "Emergency request failed");