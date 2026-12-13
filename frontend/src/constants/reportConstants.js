
export const REPORT_TYPES = [
  { value: "blood_test", label: "Blood Test" },
  { value: "urine_test", label: "Urine Test" },
  { value: "scan", label: "Scan" },
  { value: "xray", label: "X-Ray" },
  { value: "prescription", label: "Prescription" },
  { value: "diagnosis", label: "Diagnosis" },
  {
    value: "discharge_summary",
    label: "Discharge Summary",
  },
  {
    value: "medical_certificate",
    label: "Medical Certificate",
  },
  { value: "other", label: "Other" },
];

export const REPORT_STATUS = {
  PROCESSING: "processing",
  ACTIVE: "active",
  FAILED: "failed",
};

export const REPORT_MIME_TYPES = [
  "application/pdf",
  "text/plain",
];

export const MAX_REPORT_SIZE_MB = Number(
  import.meta.env.VITE_MAX_REPORT_SIZE_MB || 5
);

export const MAX_COVER_IMAGE_SIZE_MB = Number(
  import.meta.env.VITE_MAX_COVER_IMAGE_SIZE_MB || 10
);

export const REPORT_REQUEST_TIMEOUT_MS = Number(
  import.meta.env.VITE_REPORT_REQUEST_TIMEOUT_MS ||
    600000
);

export const MAX_REPORT_SIZE =
  MAX_REPORT_SIZE_MB * 1024 * 1024;

export const MAX_COVER_IMAGE_SIZE =
  MAX_COVER_IMAGE_SIZE_MB * 1024 * 1024;

export const DEFAULT_REPORT_PAGE_SIZE = 10;
