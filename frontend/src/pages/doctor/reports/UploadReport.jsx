
import {
  useEffect,
  useState,
} from "react";

import {
  Alert,
  Button,
  Card,
  Spinner,
} from "react-bootstrap";

import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { toast } from "react-toastify";

import ReportUploadForm from "../../../components/reports/ReportUploadForm.jsx";

import {
  loadApprovedReportPatients,
} from "../../../utils/reportPatientAdapter.js";

import {
  getReportErrorMessage,
} from "../../../utils/reportUtils.js";

const UploadReport = () => {
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  const [patients, setPatients] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  useEffect(() => {
    let active = true;

    const loadPatients = async () => {
      setLoading(true);

      setError("");

      try {
        const result =
          await loadApprovedReportPatients();

        if (active) {
          setPatients(result);
        }
      } catch (error) {
        const message =
          await getReportErrorMessage(
            error,
            "Unable to load approved patients"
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

    loadPatients();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const handleUploadSuccess = (report) => {
    toast.success(
      "Medical report uploaded successfully"
    );

    navigate(
      `/doctor/reports/${report._id}`,
      { replace: true }
    );
  };

  return (
    <section className="report-page">
      <div className="report-page-header">
        <div>
          <h2>Upload Medical Report</h2>

          <p className="text-muted">
            Securely upload and store medical
            reports for your approved patients.
          </p>
        </div>

        <Button
          as={Link}
          to="/doctor/reports"
          variant="outline-secondary"
        >
          My Reports
        </Button>
      </div>

      <Card className="report-card">
        <Card.Body className="p-4">
          {loading ? (
            <div className="report-loading">
              <Spinner animation="border" />

              Loading approved patients...
            </div>
          ) : error ? (
            <Alert variant="danger">
              {error}

              <div className="mt-3">
                <Button
                  size="sm"
                  variant="outline-danger"
                  onClick={() =>
                    setRefreshKey(
                      (value) => value + 1
                    )
                  }
                >
                  Retry
                </Button>
              </div>
            </Alert>
          ) : patients.length === 0 ? (
            <Alert variant="warning">
              You do not have any approved
              patients available for report
              upload.

              <div className="mt-3">
                <Button
                  as={Link}
                  to="/doctor/my-patients"
                  variant="outline-dark"
                  size="sm"
                >
                  My Patients
                </Button>
              </div>
            </Alert>
          ) : (
            <ReportUploadForm
              patients={patients}
              initialPatientId={
                searchParams.get(
                  "patientId"
                ) || ""
              }
              onSuccess={
                handleUploadSuccess
              }
            />
          )}
        </Card.Body>
      </Card>
    </section>
  );
};

export default UploadReport;
