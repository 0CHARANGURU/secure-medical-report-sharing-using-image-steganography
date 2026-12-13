
import api from "./api.js";

import {
  REPORT_REQUEST_TIMEOUT_MS,
} from "../constants/reportConstants.js";

// ==========================================
// REPORT UPLOAD
// ==========================================

export const uploadReportAPI = async (
  formData,
  { onUploadProgress, signal } = {}
) => {
  const response = await api.post(
    "/reports",
    formData,
    {
      timeout: REPORT_REQUEST_TIMEOUT_MS,
      onUploadProgress,
      signal,
    }
  );

  return response.data.data;
};

// ==========================================
// DOCTOR REPORT LIST
// ==========================================

export const getDoctorReportsAPI = async (
  params = {},
  signal
) => {
  const response = await api.get(
    "/reports/mine",
    {
      params,
      signal,
    }
  );

  return response.data.data;
};

// ==========================================
// PATIENT REPORT LIST
// ==========================================

export const getPatientReportsAPI = async (
  params = {},
  signal
) => {
  const response = await api.get(
    "/reports/patient",
    {
      params,
      signal,
    }
  );

  return response.data.data;
};

// ==========================================
// RECEIVED REPORTS
// ==========================================

export const getReceivedReportsAPI = async (
  params = {},
  signal
) => {
  const response = await api.get(
    "/reports/received",
    {
      params,
      signal,
    }
  );

  return response.data.data;
};

// ==========================================
// REPORT DETAILS
// ==========================================

export const getReportDetailsAPI = async (
  reportId,
  signal
) => {
  const response = await api.get(
    `/reports/${encodeURIComponent(reportId)}`,
    {
      signal,
    }
  );

  return response.data.data;
};

// ==========================================
// VIEW REPORT
// ==========================================

export const viewReportAPI = async (
  reportId,
  signal
) => {
  return api.get(
    `/reports/${encodeURIComponent(reportId)}/view`,
    {
      responseType: "blob",
      timeout: REPORT_REQUEST_TIMEOUT_MS,
      signal,
    }
  );
};

// ==========================================
// DOWNLOAD REPORT
// ==========================================

export const downloadReportAPI = async (
  reportId,
  signal
) => {
  return api.get(
    `/reports/${encodeURIComponent(reportId)}/download`,
    {
      responseType: "blob",
      timeout: REPORT_REQUEST_TIMEOUT_MS,
      signal,
    }
  );
};

// ==========================================
// PHASE 7 PART D
// STEGANOGRAPHIC IMAGE API SERVICES
// ==========================================

// ==========================================
// GET STEGO IMAGE INFORMATION
// ==========================================

export const getStegoImageInfoAPI = async (
  reportId,
  signal,
) => {
  const response = await api.get(
    `/reports/${encodeURIComponent(reportId)}/stego/info`,
    {
      signal,
    },
  );

  return response.data.data;
};

// ==========================================
// VIEW STEGO IMAGE
// ==========================================

export const viewStegoImageAPI = async (
  reportId,
  signal,
) => {
  return api.get(
    `/reports/${encodeURIComponent(reportId)}/stego/view`,
    {
      responseType: "blob",

      timeout: REPORT_REQUEST_TIMEOUT_MS,

      withCredentials: true,

      signal,
    },
  );
};

// ==========================================
// DOWNLOAD STEGO IMAGE
// ==========================================

export const downloadStegoImageAPI = async (
  reportId,
  signal,
) => {
  return api.get(
    `/reports/${encodeURIComponent(reportId)}/stego/download`,
    {
      responseType: "blob",

      timeout: REPORT_REQUEST_TIMEOUT_MS,

      withCredentials: true,

      signal,
    },
  );
};
