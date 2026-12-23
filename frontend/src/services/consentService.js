import api from "./api.js";

const base = "/consents";
const id = (value) => {
  if (typeof value !== "string" || !/^[a-f0-9]{24}$/i.test(value)) {
    throw new Error("Invalid MongoDB ID");
  }
  return value;
};

export const getPendingConsentsAPI = ({ page = 1, limit = 10, signal } = {}) =>
  api.get(base + "/pending", { params: { page, limit }, signal }).then(r => r.data);

export const getConsentHistoryAPI = ({ page = 1, limit = 10, signal } = {}) =>
  api.get(base + "/history", { params: { page, limit }, signal }).then(r => r.data);

export const getConsentDetailsAPI = (requestId, signal) =>
  api.get(base + "/" + id(requestId), { signal }).then(r => r.data);

export const approveConsentAPI = (requestId, message = "", signal) =>
  api.patch(base + "/" + id(requestId) + "/approve", { message }, { signal }).then(r => r.data);

export const denyConsentAPI = (requestId, message = "", signal) =>
  api.patch(base + "/" + id(requestId) + "/deny", { message }, { signal }).then(r => r.data);

export const getSharedReportsAPI = ({ page = 1, limit = 10, signal } = {}) =>
  api.get(base + "/shared-reports", { params: { page, limit }, signal }).then(r => r.data);

export const getSharedReportDetailsAPI = (requestId, signal) =>
  api.get(base + "/shared-reports/" + id(requestId), { signal }).then(r => r.data);

// Binary report data must remain outside Redux and persistent storage.
export const retrieveSharedReportAPI = async ({ requestId, reportId, action, signal }) => {
  if (!["preview", "download"].includes(action)) throw new Error("Invalid report operation");
  const response = await api.get(
    base + "/shared-reports/" + id(requestId) + "/" + id(reportId) + "/" + action,
    { responseType: "blob", signal },
  );
  if (!(response.data instanceof Blob)) throw new Error("Invalid report response");
  return {
    blob: response.data,
    contentType: (response.headers["content-type"] || response.data.type || "").split(";")[0].toLowerCase(),
    disposition: response.headers["content-disposition"] || "",
  };
};

export const getConsentError = async (error, fallback = "Request failed") => {
  const data = error?.response?.data;
  if (data instanceof Blob) {
    try {
      // Read only small JSON error bodies. Never log file contents.
      if (data.size <= 65536 && data.type.includes("json")) {
        const parsed = JSON.parse(await data.text());
        if (typeof parsed.message === "string") return parsed.message;
      }
    } catch { /* Use fallback. */ }
  } else if (typeof data?.message === "string") {
    return data.message;
  }
  if (typeof error === "string") return error;
  return typeof error?.message === "string" ? error.message : fallback;
};