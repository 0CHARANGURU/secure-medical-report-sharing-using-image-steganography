
import { useEffect, useState } from "react";

import {
  Alert,
  Button,
  ButtonGroup,
  Modal,
  Spinner,
} from "react-bootstrap";

import {
  Document,
  Page,
  pdfjs,
} from "react-pdf";

import {
  FaChevronLeft,
  FaChevronRight,
  FaSearchPlus,
  FaSearchMinus,
  FaUndo,
} from "react-icons/fa";

import {
  viewReportAPI,
} from "../../services/reportService.js";

import {
  getReportErrorMessage,
  validateReportBlob,
} from "../../utils/reportUtils.js";

// ==========================================
// PDF WORKER CONFIGURATION
// ==========================================

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

const PDF_OPTIONS = {
  isEvalSupported: false,
  enableXfa: false,
};

// ==========================================
// REPORT VIEWER
// ==========================================

const ReportViewer = ({ report, onClose }) => {
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [pdfFile, setPdfFile] = useState(null);

  const [textContent, setTextContent] =
    useState("");

  const [numPages, setNumPages] = useState(0);

  const [pageNumber, setPageNumber] =
    useState(1);

  const [scale, setScale] = useState(1);

  const [pdfError, setPdfError] = useState("");

  const reportId = report._id;

  const mimeType = report.mimeType;

  const fileSize = report.fileSize;

  // ========================================
  // RETRIEVE ORIGINAL MEDICAL REPORT
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    const loadReport = async () => {
      setLoading(true);

      setError("");

      setPdfError("");

      setPdfFile(null);

      setTextContent("");

      setNumPages(0);

      setPageNumber(1);

      setScale(1);

      try {
        const response = await viewReportAPI(
          reportId,
          controller.signal,
        );

        const blob = await validateReportBlob(
          response,
          mimeType,
        );

        if (
          Number(fileSize) !== blob.size
        ) {
          throw new Error(
            "Recovered report size does not match",
          );
        }

        if (
          !active ||
          controller.signal.aborted
        ) {
          return;
        }

        // PDF REPORT

        if (blob.type === "application/pdf") {
          setPdfFile(blob);
        }

        // TXT REPORT

        else if (blob.type === "text/plain") {
          const content = await blob.text();

          if (
            active &&
            !controller.signal.aborted
          ) {
            setTextContent(content);
          }
        }

        // UNSUPPORTED FORMAT

        else {
          throw new Error(
            "Unsupported report format",
          );
        }
      } catch (requestError) {
        if (
          !active ||
          controller.signal.aborted
        ) {
          return;
        }

        const message =
          await getReportErrorMessage(
            requestError,
            "Unable to open medical report",
          );

        if (active) {
          setError(message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadReport();

    return () => {
      active = false;

      controller.abort();
    };
  }, [reportId, mimeType, fileSize]);

  // ========================================
  // PDF LOAD SUCCESS
  // ========================================

  const handleDocumentLoadSuccess = ({
    numPages,
  }) => {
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
    setPageNumber((previous) =>
      Math.max(previous - 1, 1),
    );
  };

  const nextPage = () => {
    setPageNumber((previous) =>
      Math.min(previous + 1, numPages),
    );
  };

  // ========================================
  // ZOOM CONTROLS
  // ========================================

  const zoomIn = () => {
    setScale((previous) =>
      Math.min(previous + 0.25, 2.5),
    );
  };

  const zoomOut = () => {
    setScale((previous) =>
      Math.max(previous - 0.25, 0.5),
    );
  };

  const resetZoom = () => {
    setScale(1);
  };

  // ========================================
  // CLOSE VIEWER
  // ========================================

  const handleClose = () => {
    setPdfFile(null);

    setTextContent("");

    setError("");

    setPdfError("");

    onClose();
  };

  return (
    <Modal
      show
      onHide={handleClose}
      size="xl"
      centered
      fullscreen="md-down"
      className="report-viewer-modal"
    >
      <Modal.Header closeButton>
        <div>
          <Modal.Title>
            {report.title}
          </Modal.Title>

          <small className="text-muted">
            {report.originalFileName}
          </small>
        </div>
      </Modal.Header>

      <Modal.Body className="p-0">

        {/* LOADING STATE */}

        {loading ? (
          <div className="report-loading">
            <Spinner animation="border" />

            <span>
              Retrieving and decrypting report...
            </span>
          </div>

        /* API ERROR */

        ) : error ? (
          <Alert
            variant="danger"
            className="m-3"
          >
            {error}
          </Alert>

        /* PDF VIEWER */

        ) : pdfFile ? (
          <>
            <div className="pdf-viewer-toolbar">

              {/* PAGE NAVIGATION */}

              <div className="d-flex align-items-center gap-2">
                <Button
                  size="sm"
                  variant="outline-secondary"
                  aria-label="Previous page"
                  disabled={
                    pageNumber <= 1 ||
                    !numPages ||
                    !!pdfError
                  }
                  onClick={previousPage}
                >
                  <FaChevronLeft />
                </Button>

                <span className="pdf-page-counter">
                  Page {pageNumber} of{" "}
                  {numPages || "—"}
                </span>

                <Button
                  size="sm"
                  variant="outline-secondary"
                  aria-label="Next page"
                  disabled={
                    pageNumber >= numPages ||
                    !numPages ||
                    !!pdfError
                  }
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
                  disabled={
                    scale <= 0.5 ||
                    !numPages ||
                    !!pdfError
                  }
                  onClick={zoomOut}
                >
                  <FaSearchMinus />
                </Button>

                <Button
                  variant="outline-secondary"
                  disabled={
                    !numPages || !!pdfError
                  }
                  onClick={resetZoom}
                >
                  {Math.round(scale * 100)}%
                </Button>

                <Button
                  variant="outline-secondary"
                  aria-label="Zoom in"
                  disabled={
                    scale >= 2.5 ||
                    !numPages ||
                    !!pdfError
                  }
                  onClick={zoomIn}
                >
                  <FaSearchPlus />
                </Button>

                <Button
                  variant="outline-secondary"
                  aria-label="Reset zoom"
                  disabled={
                    !numPages || !!pdfError
                  }
                  onClick={resetZoom}
                >
                  <FaUndo />
                </Button>
              </ButtonGroup>
            </div>

            {/* PDF RENDER ERROR */}

            {pdfError ? (
              <Alert
                variant="danger"
                className="m-3"
              >
                {pdfError}
              </Alert>
            ) : (
              <div className="pdf-document-container">
                <Document
                  file={pdfFile}
                  options={PDF_OPTIONS}
                  onLoadSuccess={
                    handleDocumentLoadSuccess
                  }
                  onLoadError={
                    handleDocumentLoadError
                  }
                  onSourceError={
                    handleDocumentLoadError
                  }
                  loading={
                    <div className="report-loading">
                      <Spinner animation="border" />

                      <span>
                        Rendering PDF document...
                      </span>
                    </div>
                  }
                >
                  {numPages > 0 && (
                    <Page
                      pageNumber={pageNumber}
                      scale={scale}
                      renderTextLayer={false}
                      renderAnnotationLayer={false}
                      onRenderError={
                        handleDocumentLoadError
                      }
                      loading={
                        <Spinner animation="border" />
                      }
                    />
                  )}
                </Document>
              </div>
            )}
          </>

        /* TXT VIEWER */

        ) : (
          <div className="p-3">
            <pre className="report-text-viewer">
              {textContent}
            </pre>
          </div>
        )}
      </Modal.Body>

      <Modal.Footer>
        <small className="text-muted me-auto">
          Confidential medical document
        </small>

        <Button
          variant="secondary"
          onClick={handleClose}
        >
          Close Viewer
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default ReportViewer;
