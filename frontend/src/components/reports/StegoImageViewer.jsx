
import {
  useEffect,
  useState,
} from "react";

import {
  Alert,
  Badge,
  Button,
  ButtonGroup,
  Modal,
  Spinner,
} from "react-bootstrap";

import {
  FaSearchPlus,
  FaSearchMinus,
  FaUndo,
  FaShieldAlt,
  FaImage,
} from "react-icons/fa";

import {
  viewStegoImageAPI,
} from "../../services/reportService.js";

import {
  getReportErrorMessage,
  formatFileSize,
} from "../../utils/reportUtils.js";

import {
  validateStegoImageBlob,
} from "../../utils/stegoImageUtils.js";

const StegoImageViewer = ({
  report,
  info,
  onClose,
  onVerified,
}) => {
  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [imageUrl, setImageUrl] =
    useState("");

  const [verification, setVerification] =
    useState(null);

  const [dimensions, setDimensions] =
    useState(null);

  const [zoom, setZoom] =
    useState(1);

  const [retryKey, setRetryKey] =
    useState(0);

  const reportId = report._id;

  // ========================================
  // LOAD VERIFIED STEGANOGRAPHIC IMAGE
  // ========================================

  useEffect(() => {
    const controller =
      new AbortController();

    let active = true;

    let objectUrl = null;

    const loadImage = async () => {
      setLoading(true);

      setError("");

      setImageUrl("");

      setVerification(null);

      setDimensions(null);

      setZoom(1);

      try {
        const response =
          await viewStegoImageAPI(
            reportId,
            controller.signal,
          );

        const result =
          await validateStegoImageBlob(
            response,
            info,
          );

        if (
          !active ||
          controller.signal.aborted
        ) {
          return;
        }

        objectUrl =
          URL.createObjectURL(
            result.blob
          );

        setImageUrl(objectUrl);

        // Store only verification metadata,
        // not the image Blob.

        const verifiedDetails = {
          sha256: result.sha256,

          fileSize: result.fileSize,

          serverVerified:
            result.serverVerified,

          browserVerified:
            result.browserVerified,

          verifiedAt:
            result.verifiedAt,
        };

        setVerification(
          verifiedDetails
        );

        onVerified?.(
          verifiedDetails
        );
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

            "Unable to retrieve steganographic image",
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

    loadImage();

    // Release image and pending requests
    // when the modal is closed.

    return () => {
      active = false;

      controller.abort();

      if (objectUrl) {
        URL.revokeObjectURL(
          objectUrl
        );
      }
    };
  }, [
    reportId,
    info,
    onVerified,
    retryKey,
  ]);

  // ========================================
  // IMAGE DIMENSIONS
  // ========================================

  const handleImageLoad = (event) => {
    const image = event.currentTarget;

    setDimensions({
      width: image.naturalWidth,

      height: image.naturalHeight,
    });
  };

  const handleImageError = () => {
    setError(
      "The verified PNG could not be decoded by the browser",
    );
  };

  // ========================================
  // ZOOM CONTROLS
  // ========================================

  const zoomIn = () => {
    setZoom((previous) =>
      Math.min(previous + 0.25, 3),
    );
  };

  const zoomOut = () => {
    setZoom((previous) =>
      Math.max(previous - 0.25, 0.5),
    );
  };

  const resetZoom = () => {
    setZoom(1);
  };

  return (
    <Modal
      show
      onHide={onClose}
      size="xl"
      centered
      fullscreen="md-down"
      className="stego-viewer-modal"
    >
      <Modal.Header closeButton>
        <div>
          <Modal.Title>
            <FaImage className="me-2" />

            Steganographic Image
          </Modal.Title>

          <small className="text-muted">
            {report.title}
          </small>
        </div>
      </Modal.Header>

      <Modal.Body>
        {loading ? (
          <div className="report-loading">
            <Spinner animation="border" />

            <span>
              Retrieving image and verifying
              SHA-256 integrity...
            </span>
          </div>
        ) : error ? (
          <Alert variant="danger">
            <div>{error}</div>

            <Button
              size="sm"
              variant="outline-danger"
              className="mt-3"
              onClick={() =>
                setRetryKey(
                  (previous) =>
                    previous + 1,
                )
              }
            >
              Retry
            </Button>
          </Alert>
        ) : (
          <>
            <div className="stego-viewer-toolbar">
              <div>
                <Badge bg="success">
                  SHA-256 Verified
                </Badge>

                {dimensions && (
                  <small className="text-muted ms-3">
                    {dimensions.width}
                    {" × "}
                    {dimensions.height} px
                  </small>
                )}
              </div>

              <ButtonGroup size="sm">
                <Button
                  variant="outline-secondary"
                  aria-label="Zoom out"
                  disabled={zoom <= 0.5}
                  onClick={zoomOut}
                >
                  <FaSearchMinus />
                </Button>

                <Button
                  variant="outline-secondary"
                  onClick={resetZoom}
                >
                  {Math.round(zoom * 100)}%
                </Button>

                <Button
                  variant="outline-secondary"
                  aria-label="Zoom in"
                  disabled={zoom >= 3}
                  onClick={zoomIn}
                >
                  <FaSearchPlus />
                </Button>

                <Button
                  variant="outline-secondary"
                  aria-label="Reset zoom"
                  onClick={resetZoom}
                >
                  <FaUndo />
                </Button>
              </ButtonGroup>
            </div>

            <div className="stego-image-container">
              <img
                src={imageUrl}
                alt="Generated steganographic image"
                className="stego-preview-image"
                style={{
                  width: `${zoom * 100}%`,

                  maxWidth: "none",
                }}
                onLoad={handleImageLoad}
                onError={handleImageError}
                draggable={false}
              />
            </div>

            {verification && (
              <Alert
                variant="success"
                className="mt-3 mb-0"
              >
                <div className="fw-semibold mb-2">
                  <FaShieldAlt className="me-2" />

                  Image integrity verified
                </div>

                <div className="small">
                  Server SHA-256 verification:
                  Passed
                </div>

                <div className="small">
                  Browser SHA-256 verification:
                  Passed
                </div>

                <div className="small">
                  Image size:{" "}
                  {formatFileSize(
                    verification.fileSize,
                  )}
                </div>

                <div className="small mt-2">
                  SHA-256
                </div>

                <code className="stego-hash-value">
                  {verification.sha256}
                </code>
              </Alert>
            )}

            <p className="text-muted small mt-3 mb-0">
              This PNG contains the encrypted
              medical report. Visual appearance
              may be nearly identical to the
              original cover image because of
              LSB steganography.
            </p>
          </>
        )}
      </Modal.Body>

      <Modal.Footer>
        <small className="text-muted me-auto">
          Confidential steganographic image
        </small>

        <Button
          variant="secondary"
          onClick={onClose}
        >
          Close Viewer
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default StegoImageViewer;
