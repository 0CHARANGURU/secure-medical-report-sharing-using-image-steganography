
import {
  REPORT_TYPES,
  REPORT_MIME_TYPES,
} from "../constants/reportConstants.js";

// ==========================================
// ERROR MESSAGE HANDLING
// ==========================================

export const getReportErrorMessage = async (
  error,
  fallback = "Medical report request failed"
) => {
  if (typeof error === "string") {
    return error;
  }

  const data = error?.response?.data;

  // Blob endpoints may return JSON errors
  // represented as Blob objects.

  if (data instanceof Blob) {
    try {
      const parsed = JSON.parse(
        await data.text()
      );

      if (typeof parsed.message === "string") {
        return parsed.message;
      }
    } catch {
      // Do not display arbitrary HTML or
      // binary server error responses.
    }
  }

  if (typeof data?.message === "string") {
    return data.message;
  }

  if (
    error?.code === "ECONNABORTED" ||
    error?.code === "ETIMEDOUT"
  ) {
    return "The request timed out. Check the report list before retrying an upload.";
  }

  return error?.message || fallback;
};

// ==========================================
// REPORT TYPE LABEL
// ==========================================

export const getReportTypeLabel = (type) => {
  return (
    REPORT_TYPES.find(
      (item) => item.value === type
    )?.label || "Other"
  );
};

// ==========================================
// FORMAT FILE SIZE
// ==========================================

export const formatFileSize = (bytes) => {
  const value = Number(bytes);

  if (!Number.isFinite(value) || value < 0) {
    return "—";
  }

  if (value === 0) return "0 B";

  const units = ["B", "KB", "MB", "GB"];

  const index = Math.min(
    Math.floor(Math.log(value) / Math.log(1024)),
    units.length - 1
  );

  return `${(
    value / Math.pow(1024, index)
  ).toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
};

// ==========================================
// FORMAT DATE AND TIME
// ==========================================

export const formatReportDate = (date) => {
  if (!date) return "—";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "—";
  }

  return value.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

// ==========================================
// NORMALIZE OBJECT ID
// ==========================================

export const getObjectId = (value) => {
  if (typeof value === "string") {
    return value;
  }

  return value?._id || value?.id || "";
};

// ==========================================
// SAFE BINARY RESPONSE VALIDATION
// ==========================================

export const validateReportBlob = async (
  response,
  expectedMimeType
) => {
  const blob = response?.data;

  const mimeType = String(
    response?.headers?.["content-type"] ||
      blob?.type ||
      ""
  )
    .split(";")[0]
    .trim()
    .toLowerCase();

  if (
    !(blob instanceof Blob) ||
    blob.size === 0 ||
    !REPORT_MIME_TYPES.includes(mimeType)
  ) {
    throw new Error(
      "Invalid medical report received from server"
    );
  }

  if (
    expectedMimeType &&
    expectedMimeType !== mimeType
  ) {
    throw new Error(
      "Received report format does not match"
    );
  }

  if (mimeType === "application/pdf") {
    const signature = await blob
      .slice(0, 5)
      .text();

    if (signature !== "%PDF-") {
      throw new Error("Invalid PDF response");
    }
  }

  return new Blob([blob], {
    type: mimeType,
  });
};

// ==========================================
// SAFE DOWNLOAD FILENAME
// ==========================================

export const getDownloadFileName = (
  disposition,
  fallback = "medical-report"
) => {
  let name = fallback;

  if (typeof disposition === "string") {
    const encoded = disposition.match(
      /filename\*=UTF-8''([^;]+)/i
    );

    const regular = disposition.match(
      /filename="([^"]+)"|filename=([^;]+)/i
    );

    if (encoded?.[1]) {
      try {
        name = decodeURIComponent(encoded[1]);
      } catch {
        name = fallback;
      }
    } else if (regular) {
      name = regular[1] || regular[2];
    }
  }

  return (
    String(name)
      .replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g, "_")
      .trim()
      .slice(0, 255) || "medical-report"
  );
};

// ==========================================
// DOWNLOAD TEMPORARY BLOB
// ==========================================

export const saveReportBlob = (
  blob,
  fileName
) => {
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;

  link.download = getDownloadFileName(
    "",
    fileName
  );

  document.body.appendChild(link);

  try {
    link.click();
  } finally {
    link.remove();

    // Give the browser time to start saving
    // the file before releasing the URL.

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }
};
