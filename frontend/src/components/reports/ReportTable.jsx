
import {
  Alert,
  Button,
  Spinner,
  Table,
} from "react-bootstrap";

import { Link } from "react-router-dom";

import {
  FaEye,
  FaFilePdf,
  FaFileAlt,
} from "react-icons/fa";

import ReportStatusBadge from "./ReportStatusBadge.jsx";

import {
  formatFileSize,
  formatReportDate,
  getReportTypeLabel,
  getObjectId,
} from "../../utils/reportUtils.js";

const ReportTable = ({
  reports = [],
  loading,
  error,
  onRetry,
  detailsBasePath,
  role = "doctor",
  patientNames = {},
}) => {
  if (loading) {
    return (
      <div className="report-loading">
        <Spinner animation="border" />
        <span>Loading medical reports...</span>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="danger">
        <div>{error}</div>

        {onRetry && (
          <Button
            size="sm"
            variant="outline-danger"
            className="mt-2"
            onClick={onRetry}
          >
            Retry
          </Button>
        )}
      </Alert>
    );
  }

  if (!reports.length) {
    return (
      <div className="report-empty-state">
        <FaFileAlt size={40} />

        <h5>No medical reports found</h5>

        <p className="text-muted mb-0">
          Available medical reports will appear here.
        </p>
      </div>
    );
  }

  return (
    <Table
      responsive
      hover
      className="report-table align-middle mb-0"
    >
      <thead>
        <tr>
          <th>Report</th>

          <th>Type</th>

          <th>
            {role === "doctor"
              ? "Patient"
              : "Uploaded by"}
          </th>

          <th>Size</th>

          <th>Uploaded</th>

          <th>Status</th>

          <th>Action</th>
        </tr>
      </thead>

      <tbody>
        {reports.map((report) => {
          const patientId = getObjectId(
            report.patientId
          );

          const owner =
            role === "doctor"
              ? report.patientId?.name ||
                patientNames[patientId] ||
                patientId
              : report.doctorId?.name ||
                getObjectId(report.doctorId);

          return (
            <tr key={report._id}>
              <td>
                <div className="d-flex gap-2 align-items-center">
                  {report.mimeType ===
                  "application/pdf" ? (
                    <FaFilePdf
                      size={24}
                      className="text-danger"
                    />
                  ) : (
                    <FaFileAlt
                      size={24}
                      className="text-primary"
                    />
                  )}

                  <div>
                    <div className="fw-semibold">
                      {report.title}
                    </div>

                    <small className="text-muted">
                      {report.originalFileName}
                    </small>
                  </div>
                </div>
              </td>

              <td>
                {getReportTypeLabel(
                  report.reportType
                )}
              </td>

              <td className="report-reference">
                {owner || "—"}
              </td>

              <td>
                {formatFileSize(
                  report.fileSize
                )}
              </td>

              <td>
                {formatReportDate(
                  report.createdAt
                )}
              </td>

              <td>
                <ReportStatusBadge
                  status={report.status}
                />
              </td>

              <td>
                <Button
                  as={Link}
                  to={`${detailsBasePath}/${report._id}`}
                  variant="outline-primary"
                  size="sm"
                >
                  <FaEye className="me-1" />
                  Details
                </Button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
};

export default ReportTable;
