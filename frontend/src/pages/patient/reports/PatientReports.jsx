
import {
  useEffect,
  useState,
} from "react";

import {
  Button,
  Card,
} from "react-bootstrap";

import {
  useDispatch,
  useSelector,
} from "react-redux";

import { FaSyncAlt } from "react-icons/fa";

import {
  fetchPatientReports,
} from "../../../redux/slices/reportSlice.js";

import ReportTable from "../../../components/reports/ReportTable.jsx";

import ReportPagination from "../../../components/reports/ReportPagination.jsx";

const PatientReports = () => {
  const dispatch = useDispatch();

  const [page, setPage] = useState(1);

  const [limit, setLimit] = useState(10);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const {
    reports,
    pagination,
    loading,
    error,
  } = useSelector(
    (state) => state.reports.patientReports
  );

  useEffect(() => {
    const request = dispatch(
      fetchPatientReports({
        page,

        limit,
      })
    );

    return () => {
      request.abort();
    };
  }, [
    dispatch,
    page,
    limit,
    refreshKey,
  ]);

  const refresh = () => {
    setRefreshKey(
      (value) => value + 1
    );
  };

  return (
    <section className="report-page">
      <div className="report-page-header">
        <div>
          <h2>My Medical Reports</h2>

          <p className="text-muted">
            Securely view and download
            your medical reports.
          </p>
        </div>

        <Button
          variant="outline-secondary"
          onClick={refresh}
          disabled={loading}
        >
          <FaSyncAlt className="me-2" />

          Refresh
        </Button>
      </div>

      <Card className="report-card">
        <Card.Body>
          <ReportTable
            reports={reports}
            loading={loading}
            error={error}
            onRetry={refresh}
            role="patient"
            detailsBasePath="/patient/reports"
          />

          {!loading && !error && (
            <ReportPagination
              pagination={pagination}
              onPageChange={setPage}
              onLimitChange={(value) => {
                setLimit(value);

                setPage(1);
              }}
            />
          )}
        </Card.Body>
      </Card>
    </section>
  );
};

export default PatientReports;
