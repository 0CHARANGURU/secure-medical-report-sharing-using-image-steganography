import { useEffect, useRef, useState } from "react";

import { Alert, Button, Card, Col, Row, Spinner } from "react-bootstrap";

import { Link } from "react-router-dom";

import {
  FaArrowLeft,
  FaDownload,
  FaEye,
  FaFileAlt,
  FaShieldAlt,
} from "react-icons/fa";

import { toast } from "react-toastify";

import ReportViewer from "./ReportViewer.jsx";

import ReportStatusBadge from "./ReportStatusBadge.jsx";

import { downloadReportAPI } from "../../services/reportService.js";

import {
  formatFileSize,
  formatReportDate,
  getReportTypeLabel,
  getObjectId,
  getReportErrorMessage,
  validateReportBlob,
  getDownloadFileName,
  saveReportBlob,
} from "../../utils/reportUtils.js";

import { useSelector } from "react-redux";

import StegoImagePanel from "./StegoImagePanel.jsx";

const ReportDetailsPanel = ({ report, backPath }) => {
  const currentUser = useSelector((state) => state.auth.user);

  const currentUserId = currentUser?._id || currentUser?.id;

  const reportDoctorId = getObjectId(report.doctorId);

  const canAccessStegoImage =
    currentUser?.role === "doctor" &&
    Boolean(currentUserId) &&
    String(currentUserId) === String(reportDoctorId);
  const [viewerOpen, setViewerOpen] = useState(false);

  const [downloading, setDownloading] = useState(false);

  const [downloadError, setDownloadError] = useState("");

  const requestRef = useRef(null);

  useEffect(() => {
    return () => {
      requestRef.current?.abort();
    };
  }, []);

  // ========================================
  // DOWNLOAD ORIGINAL REPORT
  // ========================================

  const handleDownload = async () => {
    if (requestRef.current) return;

    const controller = new AbortController();

    requestRef.current = controller;

    setDownloading(true);

    setDownloadError("");

    try {
      const response = await downloadReportAPI(report._id, controller.signal);

      const blob = await validateReportBlob(response, report.mimeType);

      if (controller.signal.aborted) {
        return;
      }

      if (Number(report.fileSize) !== blob.size) {
        throw new Error("Downloaded report size does not match");
      }

      const fileName = getDownloadFileName(
        response.headers["content-disposition"],

        report.originalFileName,
      );

      saveReportBlob(blob, fileName);

      toast.success("Report download started");
    } catch (error) {
      if (controller.signal.aborted) return;

      const message = await getReportErrorMessage(
        error,
        "Unable to download report",
      );

      if (!controller.signal.aborted) {
        setDownloadError(message);
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
      }

      if (!controller.signal.aborted) {
        setDownloading(false);
      }
    }
  };

  const fields = [
    ["Report type", getReportTypeLabel(report.reportType)],

    ["Original filename", report.originalFileName],

    [
      "File format",
      report.mimeType === "application/pdf" ? "PDF Document" : "Text Document",
    ],

    ["File size", formatFileSize(report.fileSize)],

    ["Uploaded date", formatReportDate(report.createdAt)],

    ["Last updated", formatReportDate(report.updatedAt)],

    ["Doctor", report.doctorId?.name || getObjectId(report.doctorId)],

    ["Patient", report.patientId?.name || getObjectId(report.patientId)],
  ];

  return (
    <>
      <div className="report-page-header">
        <div>
          <Button
            as={Link}
            to={backPath}
            variant="link"
            className="p-0 mb-3 text-decoration-none"
          >
            <FaArrowLeft className="me-2" />
            Back to Reports
          </Button>

          <h2>Medical Report Details</h2>

          <p className="text-muted mb-0">
            View and download the original medical document.
          </p>
        </div>
      </div>

      {downloadError && <Alert variant="danger">{downloadError}</Alert>}

      <Card className="report-card">
        <Card.Body className="p-4">
          <div className="d-flex gap-3 align-items-start mb-4">
            <div className="report-file-icon">
              <FaFileAlt size={28} />
            </div>

            <div className="flex-grow-1">
              <h4>{report.title}</h4>

              <p className="text-muted mb-0">{report.originalFileName}</p>
            </div>

            <ReportStatusBadge status={report.status} />
          </div>

          <Row className="g-3">
            {fields.map(([label, value]) => (
              <Col key={label} sm={6}>
                <div className="report-detail-field">
                  <small className="text-muted">{label}</small>

                  <div className="fw-medium">{value || "—"}</div>
                </div>
              </Col>
            ))}
          </Row>

          <hr />

          <h6>Description</h6>

          <p className="report-description">
            {report.description || "No description provided."}
          </p>

          <Alert variant="success">
            <FaShieldAlt className="me-2" />
            The server verifies report integrity before returning the original
            file.
          </Alert>

          <div className="d-flex flex-wrap gap-2">
            <Button
              className="report-primary-button"
              disabled={report.status !== "active" || downloading}
              onClick={() => setViewerOpen(true)}
            >
              <FaEye className="me-2" />
              View Report
            </Button>

            <Button
              variant="outline-primary"
              disabled={report.status !== "active" || downloading}
              onClick={handleDownload}
            >
              {downloading ? (
                <>
                  <Spinner size="sm" animation="border" className="me-2" />
                  Downloading...
                </>
              ) : (
                <>
                  <FaDownload className="me-2" />
                  Download Report
                </>
              )}
            </Button>
          </div>
        </Card.Body>
      </Card>

      {/* PHASE 7 PART D - STEGANOGRAPHY PANEL */}

      {canAccessStegoImage && (
        <StegoImagePanel key={report._id} report={report} />
      )}

      {viewerOpen && (
        <ReportViewer
          key={report._id}
          report={report}
          onClose={() => setViewerOpen(false)}
        />
      )}
    </>
  );
};

export default ReportDetailsPanel;
