import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert, Button, ButtonGroup, Modal, Spinner } from "react-bootstrap";
import { toast } from "react-toastify";
import { Document, Page, pdfjs } from "react-pdf";
import {
  FaChevronLeft,
  FaChevronRight,
  FaSearchPlus,
  FaSearchMinus,
  FaUndo,
} from "react-icons/fa";
import {
  fetchSharedReports,
  fetchSharedReportDetails,
} from "../../redux/slices/consentSlice.js";
import {
  retrieveSharedReportAPI,
  getConsentError,
  getSharedReportDetailsAPI,
} from "../../services/consentService.js";
import {
  ConsentList,
  ConsentSummary,
  LoadingConsent,
  useConsentDetail,
} from "../../components/consents/ConsentUI.jsx";

import SharedStegoVerification from "../../components/consents/SharedStegoVerification.jsx";
import {
  isEmergencyActive,
  useEmergencyClock,
} from "../../components/emergency/EmergencyUI.jsx";

// Vite bundles the worker locally. No medical data is sent to a CDN.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

const PDF_OPTIONS = {
  isEvalSupported: false,
  enableXfa: false,
};

const path = "/doctor/shared-reports";

const objectId = (value) => String(value?._id ?? value ?? "");
const validEmergency = (item, now = Date.now()) =>
  isEmergencyActive(item, now) && !item?.expiredAt;

const safeName = (value) =>
  String(value || "medical-report")
    .split(/[\\/]/)
    .pop()
    .replace(/[\x00-\x1f\x7f]/g, "_") || "medical-report";

export function SharedReports() {
  return (
    <ConsentList
      title="Received medical reports"
      slot="shared"
      thunk={fetchSharedReports}
      detailPath={path}
      shared
      empty="You have no accessible shared reports on this page."
    />
  );
}

// Only render the Blob returned by the authorized shared-report endpoint.
// Unmounting the modal also unmounts react-pdf and its document/page tasks.
function ProtectedPdfPreview({ blob }) {
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1);
  const [pdfError, setPdfError] = useState("");
  const pdfFile = blob;

  const handleDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);

    setPageNumber(1);

    setPdfError("");
  };

  // ========================================
  // PDF LOAD ERROR
  // ========================================

  const handleDocumentLoadError = () => {
    setPdfError(
      "Unable to render this PDF document. Please use Download Report.",
    );
  };

  // ========================================
  // PAGE NAVIGATION
  // ========================================

  const previousPage = () => {
    setPageNumber((previous) => Math.max(previous - 1, 1));
  };

  const nextPage = () => {
    setPageNumber((previous) => Math.min(previous + 1, numPages));
  };

  // ========================================
  // ZOOM CONTROLS
  // ========================================

  const zoomIn = () => {
    setScale((previous) => Math.min(previous + 0.25, 2.5));
  };

  const zoomOut = () => {
    setScale((previous) => Math.max(previous - 0.25, 0.5));
  };

  const resetZoom = () => {
    setScale(1);
  };

  return (
    <>
      <div className="pdf-viewer-toolbar">
        {/* PAGE NAVIGATION */}

        <div className="d-flex align-items-center gap-2">
          <Button
            size="sm"
            variant="outline-secondary"
            aria-label="Previous page"
            disabled={pageNumber <= 1 || !numPages || !!pdfError}
            onClick={previousPage}
          >
            <FaChevronLeft />
          </Button>

          <span className="pdf-page-counter">
            Page {pageNumber} of {numPages || "—"}
          </span>

          <Button
            size="sm"
            variant="outline-secondary"
            aria-label="Next page"
            disabled={pageNumber >= numPages || !numPages || !!pdfError}
            onClick={nextPage}
          >
            <FaChevronRight />
          </Button>
        </div>

        {/* ZOOM CONTROLS */}

        <ButtonGroup size="sm">
          <Button
            variant="outline-secondary"
            aria-label="Zoom out"
            disabled={scale <= 0.5 || !numPages || !!pdfError}
            onClick={zoomOut}
          >
            <FaSearchMinus />
          </Button>

          <Button
            variant="outline-secondary"
            disabled={!numPages || !!pdfError}
            onClick={resetZoom}
          >
            {Math.round(scale * 100)}%
          </Button>

          <Button
            variant="outline-secondary"
            aria-label="Zoom in"
            disabled={scale >= 2.5 || !numPages || !!pdfError}
            onClick={zoomIn}
          >
            <FaSearchPlus />
          </Button>

          <Button
            variant="outline-secondary"
            aria-label="Reset zoom"
            disabled={!numPages || !!pdfError}
            onClick={resetZoom}
          >
            <FaUndo />
          </Button>
        </ButtonGroup>
      </div>

      {/* PDF RENDER ERROR */}

      {pdfError ? (
        <Alert variant="danger" className="m-3">
          {pdfError}
        </Alert>
      ) : (
        <div className="pdf-document-container">
          <Document
            file={pdfFile}
            options={PDF_OPTIONS}
            onLoadSuccess={handleDocumentLoadSuccess}
            onLoadError={handleDocumentLoadError}
            onSourceError={handleDocumentLoadError}
            loading={
              <div className="report-loading">
                <Spinner animation="border" />

                <span>Rendering PDF document...</span>
              </div>
            }
          >
            {numPages > 0 && (
              <Page
                pageNumber={pageNumber}
                scale={scale}
                renderTextLayer={false}
                renderAnnotationLayer={false}
                onRenderError={handleDocumentLoadError}
                loading={<Spinner animation="border" />}
              />
            )}
          </Document>
        </div>
      )}
    </>
  );
}

// Report bytes, text and object URLs exist only within the viewer components.
function SharedReportActions({ item }) {
  const [viewer, setViewer] = useState(false);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const running = useRef(null);
  const previewURL = useRef(null);
  const downloadURLs = useRef(new Map());
  const mounted = useRef(true);

  const revokePreview = () => {
    if (previewURL.current) URL.revokeObjectURL(previewURL.current);
    previewURL.current = null;
  };
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      running.current?.abort();
      running.current = null;
      revokePreview();
      for (const [url, timer] of downloadURLs.current) {
        clearTimeout(timer);
        URL.revokeObjectURL(url);
      }
      downloadURLs.current.clear();
    };
  }, []);

  const closeViewer = () => {
    if (running.current) running.current.abort();
    running.current = null;
    revokePreview();
    setPreview(null);
    setViewer(false);
    setBusy(null);
    setError("");
  };

  const retrieve = async (action) => {
    if (running.current) return;
    const controller = new AbortController();
    running.current = controller;
    setBusy(action);
    setError("");
    if (action === "preview") {
      revokePreview();
      setPreview(null);
      setViewer(true);
    }
    const valid = () =>
      mounted.current &&
      running.current === controller &&
      !controller.signal.aborted &&
      (!item.isEmergency || validEmergency(item));
    try {
      const { blob, contentType } = await retrieveSharedReportAPI({
        requestId: objectId(item._id),
        reportId: objectId(item.reportId),
        action,
        signal: controller.signal,
      });
      if (!valid()) return;
      if (action === "download") {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = safeName(item.report?.originalFileName);
        document.body.appendChild(link);
        try {
          link.click();
        } finally {
          link.remove();
          const timer = window.setTimeout(() => {
            URL.revokeObjectURL(url);
            downloadURLs.current.delete(url);
          }, 1000);
          downloadURLs.current.set(url, timer);
        }
        toast.success("Report download started");
      } else {
        // Supported previews are rendered locally from the authorized Blob.
        // Content-Disposition: attachment does not prevent local preview.
        let mime = String(contentType || blob.type || "")
          .split(";")[0]
          .trim()
          .toLowerCase();

        // Some servers send a PDF as an octet stream. Confirm the signature.
        if (!mime || mime === "application/octet-stream") {
          const header = await blob.slice(0, 5).text();
          if (!valid()) return;
          if (header === "%PDF-") mime = "application/pdf";
        }

        if (mime === "application/pdf") {
          setPreview({ kind: "pdf", blob });
        } else if (mime === "text/plain") {
          if (blob.size > 1024 * 1024) {
            setPreview({ kind: "unsupported" });
          } else {
            const text = await blob.text();
            if (valid()) setPreview({ kind: "text", text });
          }
        } else if (["image/png", "image/jpeg"].includes(mime)) {
          const url = URL.createObjectURL(new Blob([blob], { type: mime }));
          previewURL.current = url;
          setPreview({ kind: "image", url });
        } else {
          setPreview({ kind: "unsupported" });
        }
      }
    } catch (err) {
      const message = await getConsentError(err, "Unable to retrieve report");
      if (valid()) {
        if (action === "preview") setError(message);
        else toast.error(message);
      }
    } finally {
      if (running.current === controller) {
        running.current = null;
        if (mounted.current) setBusy(null);
      }
    }
  };

  return (
    <>
      <div className="d-flex flex-wrap gap-2">
        <Button
          variant="primary"
          disabled={Boolean(busy)}
          onClick={() => retrieve("preview")}
        >
          {busy === "preview" ? "Loading preview…" : "Preview report"}
        </Button>
        <Button
          variant="outline-success"
          disabled={Boolean(busy)}
          onClick={() => retrieve("download")}
        >
          {busy === "download" ? "Downloading…" : "Download report"}
        </Button>
      </div>
      <Modal
        show={viewer}
        onHide={closeViewer}
        size="xl"
        centered
        fullscreen="md-down"
        className="report-viewer-modal"
      >
        <Modal.Header closeButton>
          <div>
            <Modal.Title>{item.report?.title || "Medical report"}</Modal.Title>
            <small className="text-muted">
              {item.report?.originalFileName}
            </small>
          </div>
        </Modal.Header>
        <Modal.Body className="p-0">
          {busy === "preview" && (
            <div className="report-loading">
              <Spinner animation="border" />
              <span>Retrieving and decrypting report...</span>
            </div>
          )}
          {error && (
            <Alert variant="danger" className="m-3">
              {error}
            </Alert>
          )}
          {viewer && preview?.kind === "pdf" && (
            <ProtectedPdfPreview blob={preview.blob} />
          )}
          {preview?.kind === "image" && (
            <img
              src={preview.url}
              alt="Selected medical report"
              className="img-fluid d-block mx-auto"
            />
          )}
          {preview?.kind === "text" && (
            <div className="p-3">
              <pre
                className="report-text-viewer"
                style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
              >
                {preview.text}
              </pre>
            </div>
          )}
          {preview?.kind === "unsupported" && (
            <Alert variant="info" className="m-3">
              This file cannot be previewed here. Use Download report instead.
            </Alert>
          )}
        </Modal.Body>
        <Modal.Footer>
          <small className="text-muted me-auto">
            Confidential medical document
          </small>
          <Button variant="secondary" onClick={closeViewer}>
            Close Viewer
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}

export function SharedReportDetails() {
  const { requestId } = useParams();
  const {
    data: item,
    loading,
    error,
    reload,
  } = useConsentDetail("doctorDetail", fetchSharedReportDetails, requestId);
  if (loading) return <LoadingConsent />;
  if (error || !item)
    return (
      <div className="p-3">
        <Alert variant="danger">{error || "Shared report unavailable"}</Alert>
        <Button as={Link} to={path} variant="outline-secondary">
          Back to shared reports
        </Button>
      </div>
    );
  return (
    <div className="container-fluid py-3">
      <div className="d-flex justify-content-between flex-wrap gap-2 align-items-center mb-3">
        <h3 className="mb-0">Shared report details</h3>
        <div className="d-flex gap-2">
          <Button variant="outline-secondary" onClick={reload}>
            Refresh
          </Button>
          <Button as={Link} to={path} variant="outline-primary">
            Back to reports
          </Button>
        </div>
      </div>
      <ConsentSummary item={item} />
      <SharedAccessPanel
        key={objectId(item._id) + ":" + objectId(item.reportId)}
        item={item}
      />
    </div>
  );
}
// /** Keep normal consent behavior; temporary grants unmount the existing
//  * viewers at expiry or when periodic server authorization fails. */
// function SharedAccessPanel({ item }) {
//   const now = useEmergencyClock();
//   const [blocked, setBlocked] = useState(false);
//   const activeEmergency = validEmergency(item, now);
//   const emergency = item.isEmergency === true;
//   const requestId = objectId(item._id),
//     reportId = objectId(item.reportId);
//   useEffect(() => {
//     setBlocked(false);
//     if (!emergency || !activeEmergency) return;
//     let alive = true;
//     let controller = null;
//     const check = async () => {
//       if (controller) return;
//       controller = new AbortController();
//       try {
//         const res = await getSharedReportDetailsAPI(
//           requestId,
//           controller.signal,
//         );
//         const next = res?.data?.data ?? res?.data ?? res;
//         if (alive)
//           setBlocked(
//             !validEmergency(next) || objectId(next.reportId) !== reportId,
//           );
//       } catch {
//         if (alive) setBlocked(true);
//       } finally {
//         controller = null;
//       }
//     };
//     const timer = window.setInterval(check, 15000);
//     window.addEventListener("focus", check);
//     return () => {
//       alive = false;
//       controller?.abort();
//       window.clearInterval(timer);
//       window.removeEventListener("focus", check);
//     };
//   }, [requestId, reportId, emergency, activeEmergency]);

//   const canAccess =
//     Boolean(item.report && requestId && reportId) &&
//     (emergency
//       ? activeEmergency && !blocked
//       : item.status === "APPROVED" &&
//         item.isActive === true &&
//         item.consentBypassed !== true &&
//         !item.revokedAt &&
//         !item.expiredAt);
//   return (
//     <>
//       {canAccess ? (
//         <>
//           <Alert variant={emergency ? "warning" : "success"}>
//             {emergency
//               ? "Temporary emergency access. Patient consent was bypassed, not approved."
//               : "Patient consent approved."}{" "}
//             Authorization is checked by the server on every retrieval.
//           </Alert>
//           <SharedReportActions item={item} />
//           <SharedStegoVerification requestId={requestId} reportId={reportId} />
//         </>
//       ) : (
//         <Alert variant="warning">
//           Report access is unavailable.{" "}
//           {blocked &&
//             "The latest server authorization check failed. Refresh to retry."}
//         </Alert>
//       )}
//     </>
//   );
// }

// Replace ONLY the existing SharedAccessPanel function inside
// DoctorSharedReportPages.jsx; keep all existing imports, helper functions,
// ProtectedPdfPreview, SharedReportActions and SharedReportDetails.
// This replacement uses the already imported hooks and services.

const phase11NormalGrantValid = (grant) =>
  grant?.status === "APPROVED" && grant?.isActive === true
  && grant?.isEmergency !== true && grant?.consentBypassed !== true
  && !grant?.revokedAt && !grant?.expiredAt && !grant?.accessExpiresAt;

function SharedAccessPanel({ item }) {
  const now = useEmergencyClock();
  const [blocked, setBlocked] = useState(false);
  const emergency = item.isEmergency === true || item.consentBypassed === true
    || item.status === "EMERGENCY_GRANTED";
  const requestId = objectId(item._id);
  const reportId = objectId(item.reportId);

  const eligible = Boolean(item.report && requestId && reportId) && (emergency
    ? validEmergency(item, now) && !item.revokedAt
    : phase11NormalGrantValid(item));

  useEffect(() => {
    if (!eligible) return;
    let alive = true;
    let controller = null;
    const check = async () => {
      if (!alive || controller) return;
      controller = new AbortController();
      try {
        const response = await getSharedReportDetailsAPI(requestId, controller.signal);
        const next = response?.data?.data ?? response?.data ?? response;
        if (!alive) return;
        const sameGrant = objectId(next?._id) === requestId
          && objectId(next?.reportId) === reportId;
        const allowed = emergency
          ? validEmergency(next, Date.now()) && !next?.revokedAt
          : phase11NormalGrantValid(next);
        setBlocked(!sameGrant || !allowed);
      } catch {
        // Fail closed on denied access or an unconfirmed current authorization.
        if (alive) setBlocked(true);
      } finally {
        controller = null;
      }
    };

    check();
    const timer = window.setInterval(check, 15000);
    window.addEventListener("focus", check);
    return () => {
      alive = false;
      controller?.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [requestId, reportId, emergency, eligible]);

  const canAccess = eligible && !blocked;
  return <>
    {canAccess ? <>
      <Alert variant={emergency ? "warning" : "success"}>
        {emergency ? "Temporary emergency access. Patient consent was bypassed, not approved."
          : "Patient consent approved."} The server checks authorization on every retrieval.
      </Alert>
      <SharedReportActions item={item} />
      <SharedStegoVerification requestId={requestId} reportId={reportId} />
    </> : <Alert variant="warning">
      Report access is unavailable. {blocked
        ? "Current authorization could not be confirmed. Refresh the report details to retry."
        : "The access permission may have been revoked or expired."}
    </Alert>}
  </>;
}
