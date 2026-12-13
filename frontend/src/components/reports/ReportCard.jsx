
import {
  Card,
  Button,
} from "react-bootstrap";

import { Link } from "react-router-dom";

import {
  FaFilePdf,
  FaFileAlt,
} from "react-icons/fa";

import ReportStatusBadge from "./ReportStatusBadge.jsx";

import {
  getReportTypeLabel,
  formatFileSize,
  formatReportDate,
} from "../../utils/reportUtils.js";

const ReportCard = ({
  report,
  detailsBasePath,
}) => {
  return (
    <Card className="report-card h-100">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-start mb-3">
          {report.mimeType === "application/pdf" ? (
            <FaFilePdf
              size={32}
              className="text-danger"
            />
          ) : (
            <FaFileAlt
              size={32}
              className="text-primary"
            />
          )}

          <ReportStatusBadge
            status={report.status}
          />
        </div>

        <Card.Title>
          {report.title}
        </Card.Title>

        <p className="text-muted small">
          {getReportTypeLabel(
            report.reportType
          )}
        </p>

        <p className="report-card-description">
          {report.description ||
            "No description provided."}
        </p>

        <div className="small text-muted mb-3">
          <div>
            {formatFileSize(report.fileSize)}
          </div>

          <div>
            {formatReportDate(
              report.createdAt
            )}
          </div>
        </div>

        <Button
          as={Link}
          to={`${detailsBasePath}/${report._id}`}
          variant="outline-primary"
          className="w-100"
        >
          View Details
        </Button>
      </Card.Body>
    </Card>
  );
};

export default ReportCard;
