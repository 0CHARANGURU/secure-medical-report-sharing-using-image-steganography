
import {
  useEffect,
  useState,
} from "react";

import {
  Alert,
  Button,
  Spinner,
} from "react-bootstrap";

import {
  useDispatch,
  useSelector,
} from "react-redux";

import {
  Link,
  useParams,
} from "react-router-dom";

import {
  fetchReportDetails,
  clearSelectedReport,
} from "../../../redux/slices/reportSlice.js";

import ReportDetailsPanel from "../../../components/reports/ReportDetailsPanel.jsx";

const ReportDetails = ({
  backPath = "/doctor/reports",
}) => {
  const { id } = useParams();

  const dispatch = useDispatch();

  const [refreshKey, setRefreshKey] =
    useState(0);

  const {
    report,
    loading,
    error,
  } = useSelector(
    (state) => state.reports.details
  );

  useEffect(() => {
    const request = dispatch(
      fetchReportDetails(id)
    );

    return () => {
      request.abort();

      dispatch(clearSelectedReport());
    };
  }, [dispatch, id, refreshKey]);

  // Never render stale details belonging
  // to a previously selected report ID.

  const currentReport =
    report?._id === id ? report : null;

  return (
    <section className="report-page">
      {loading ? (
        <div className="report-loading">
          <Spinner animation="border" />

          Loading medical report...
        </div>
      ) : error ? (
        <Alert variant="danger">
          <h5>Unable to access report</h5>

          <p>{error}</p>

          <div className="d-flex gap-2">
            <Button
              as={Link}
              to={backPath}
              variant="outline-secondary"
            >
              Back to Reports
            </Button>

            <Button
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
      ) : currentReport ? (
        <ReportDetailsPanel
          key={currentReport._id}
          report={currentReport}
          backPath={backPath}
        />
      ) : (
        <div className="report-loading">
          <Spinner animation="border" />

          Loading medical report...
        </div>
      )}
    </section>
  );
};

export default ReportDetails;
