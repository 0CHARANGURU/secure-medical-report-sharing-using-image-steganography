
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Row,
  Spinner,
} from "react-bootstrap";

import {
  FaImage,
  FaEye,
  FaDownload,
  FaShieldAlt,
  FaSyncAlt,
  FaCopy,
  FaLock,
} from "react-icons/fa";

import { toast } from "react-toastify";

import {
  getStegoImageInfoAPI,
  downloadStegoImageAPI,
} from "../../services/reportService.js";

import {
  formatFileSize,
  formatReportDate,
  getReportErrorMessage,
  getDownloadFileName,
  saveReportBlob,
} from "../../utils/reportUtils.js";

import {
  validateStegoImageBlob,
} from "../../utils/stegoImageUtils.js";

import StegoImageViewer from "./StegoImageViewer.jsx";

const StegoImagePanel = ({
  report,
}) => {
  const [info, setInfo] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [downloadError, setDownloadError] =
    useState("");

  const [downloading, setDownloading] =
    useState(false);

  const [viewerOpen, setViewerOpen] =
    useState(false);

  const [verification, setVerification] =
    useState(null);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const downloadRef = useRef(null);

  const reportId = report._id;

  // ========================================
  // LOAD STEGANOGRAPHY INFORMATION
  // ========================================

  useEffect(() => {
    const controller =
      new AbortController();

    let active = true;

    const loadInfo = async () => {
      setLoading(true);

      setError("");

      setInfo(null);

      setVerification(null);

      try {
        const result =
          await getStegoImageInfoAPI(
            reportId,
            controller.signal,
          );

        if (
          !result ||
          result.reportId !== reportId ||
          !/^[a-f0-9]{64}$/i.test(
            result.sha256 || "",
          )
        ) {
          throw new Error(
            "Invalid steganographic image information",
          );
        }

        if (
          active &&
          !controller.signal.aborted
        ) {
          setInfo(result);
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

            "Unable to retrieve steganography information",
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

    loadInfo();

    return () => {
      active = false;

      controller.abort();
    };
  }, [
    reportId,
    refreshKey,
  ]);

  // ========================================
  // DOWNLOAD CLEANUP ON UNMOUNT
  // ========================================

  useEffect(() => {
    return () => {
      downloadRef.current?.abort();
    };
  }, [reportId]);

  // ========================================
  // OPEN STEGO IMAGE VIEWER
  // ========================================

  const handleView = () => {
    setVerification(null);

    setViewerOpen(true);
  };

  // ========================================
  // DOWNLOAD STEGANOGRAPHIC PNG
  // ========================================

  const handleDownload = async () => {
    if (
      downloadRef.current ||
      !info
    ) {
      return;
    }

    const controller =
      new AbortController();

    downloadRef.current = controller;

    setDownloading(true);

    setDownloadError("");

    setVerification(null);

    try {
      const response =
        await downloadStegoImageAPI(
          reportId,
          controller.signal,
        );

      const result =
        await validateStegoImageBlob(
          response,
          info,
        );

      if (
        controller.signal.aborted
      ) {
        return;
      }

      const fileName =
        getDownloadFileName(
          response.headers[
            "content-disposition"
          ],

          info.fileName ||
            `stego-${reportId}.png`,
        );

      // Existing utility downloads the exact
      // Blob and later revokes its object URL.

      saveReportBlob(
        result.blob,
        fileName,
      );

      setVerification({
        sha256: result.sha256,

        fileSize: result.fileSize,

        serverVerified:
          result.serverVerified,

        browserVerified:
          result.browserVerified,

        verifiedAt:
          result.verifiedAt,
      });

      toast.success(
        "Verified steganographic image download started",
      );
    } catch (requestError) {
      if (
        controller.signal.aborted
      ) {
        return;
      }

      const message =
        await getReportErrorMessage(
          requestError,

          "Unable to download steganographic image",
        );

      if (
        !controller.signal.aborted
      ) {
        setDownloadError(message);
      }
    } finally {
      if (
        downloadRef.current ===
        controller
      ) {
        downloadRef.current = null;
      }

      if (
        !controller.signal.aborted
      ) {
        setDownloading(false);
      }
    }
  };

  // ========================================
  // COPY SHA-256 HASH
  // ========================================

  const handleCopyHash = async () => {
    if (!info?.sha256) return;

    try {
      await navigator.clipboard.writeText(
        info.sha256,
      );

      toast.success(
        "SHA-256 hash copied",
      );
    } catch {
      toast.error(
        "Unable to copy hash",
      );
    }
  };

  // ========================================
  // REFRESH METADATA
  // ========================================

  const handleRefresh = () => {
    setDownloadError("");

    setRefreshKey(
      (previous) => previous + 1,
    );
  };

  const integrityPassed =
    verification?.serverVerified === true &&
    verification?.browserVerified === true;

  const fields = info
    ? [
        [
          "Encryption algorithm",
          info.encryptionAlgorithm,
        ],

        [
          "Steganography technique",
          info.steganographyTechnique,
        ],

        [
          "Output format",
          "PNG",
        ],

        [
          "Hash algorithm",
          info.hashAlgorithm,
        ],

        [
          "Stego image size",
          formatFileSize(info.fileSize),
        ],

        [
          "Storage provider",
          info.storageProvider,
        ],

        [
          "Storage access",
          info.storageAccess,
        ],

        [
          "Cloud resource type",
          info.resourceType,
        ],
      ]
    : [];

  return (
    <Card className="report-card stego-info-card mt-4">
      <Card.Body className="p-4">
        <div className="stego-info-header">
          <div className="d-flex gap-3 align-items-center">
            <div className="stego-info-icon">
              <FaImage size={25} />
            </div>

            <div>
              <h5 className="mb-1">
                Steganography Information
              </h5>

              <p className="text-muted small mb-0">
                Generated encrypted image
                and integrity verification.
              </p>
            </div>
          </div>

          <Button
            size="sm"
            variant="outline-secondary"
            disabled={
              loading ||
              downloading ||
              viewerOpen
            }
            onClick={handleRefresh}
          >
            <FaSyncAlt className="me-1" />

            Refresh
          </Button>
        </div>

        {loading ? (
          <div className="report-loading">
            <Spinner animation="border" />

            <span>
              Loading steganography information...
            </span>
          </div>
        ) : error ? (
          <Alert
            variant="danger"
            className="mt-3 mb-0"
          >
            {error}

            <div className="mt-3">
              <Button
                size="sm"
                variant="outline-danger"
                onClick={handleRefresh}
              >
                Retry
              </Button>
            </div>
          </Alert>
        ) : info ? (
          <>
            <hr />

            <Row className="g-3">
              {fields.map(
                ([label, value]) => (
                  <Col
                    key={label}
                    xs={12}
                    sm={6}
                    lg={3}
                  >
                    <div className="stego-info-field">
                      <small>
                        {label}
                      </small>

                      <div>
                        {value || "—"}
                      </div>
                    </div>
                  </Col>
                ),
              )}
            </Row>

            {/* SHA-256 HASH */}

            <div className="stego-hash-section mt-4">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h6 className="mb-0">
                  Stored SHA-256 Hash
                </h6>

                <Button
                  size="sm"
                  variant="outline-secondary"
                  onClick={handleCopyHash}
                >
                  <FaCopy className="me-1" />

                  Copy
                </Button>
              </div>

              <code className="stego-hash-value">
                {info.sha256}
              </code>
            </div>

            {/* INTEGRITY STATUS */}

            <div className="stego-verification-section mt-3">
              <div className="d-flex gap-2 align-items-center flex-wrap">
                <FaShieldAlt
                  className={
                    integrityPassed
                      ? "text-success"
                      : "text-secondary"
                  }
                />

                <span className="fw-semibold">
                  Image Integrity
                </span>

                <Badge
                  bg={
                    integrityPassed
                      ? "success"
                      : "secondary"
                  }
                >
                  {integrityPassed
                    ? "Verified"
                    : "Not yet verified"}
                </Badge>
              </div>

              <small className="text-muted d-block mt-2">
                {integrityPassed
                  ? `Last verified: ${formatReportDate(
                      verification.verifiedAt,
                    )}`
                  : "View or download the image to perform server and browser SHA-256 verification."}
              </small>
            </div>

            {downloadError && (
              <Alert
                variant="danger"
                className="mt-3"
              >
                {downloadError}
              </Alert>
            )}

            {/* STEGO IMAGE ACTIONS */}

            <div className="d-flex flex-wrap gap-2 mt-4">
              <Button
                className="report-primary-button"
                disabled={
                  downloading ||
                  viewerOpen
                }
                onClick={handleView}
              >
                <FaEye className="me-2" />

                View Stego Image
              </Button>

              <Button
                variant="outline-primary"
                disabled={
                  downloading ||
                  viewerOpen
                }
                onClick={handleDownload}
              >
                {downloading ? (
                  <>
                    <Spinner
                      animation="border"
                      size="sm"
                      className="me-2"
                    />

                    Verifying and downloading...
                  </>
                ) : (
                  <>
                    <FaDownload className="me-2" />

                    Download Stego Image
                  </>
                )}
              </Button>
            </div>

            <Alert
              variant="info"
              className="mt-4 mb-0 small"
            >
              <FaLock className="me-2" />

              This image contains the encrypted
              medical report. Only the
              uploading doctor can retrieve it.
              Do not resize, edit, or convert
              the original downloaded PNG.
            </Alert>
          </>
        ) : null}

        {viewerOpen && info && (
          <StegoImageViewer
            key={reportId}
            report={report}
            info={info}
            onClose={() =>
              setViewerOpen(false)
            }
            onVerified={
              setVerification
            }
          />
        )}
      </Card.Body>
    </Card>
  );
};

export default StegoImagePanel;
