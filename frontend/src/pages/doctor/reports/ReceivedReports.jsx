
import { useEffect } from "react";

import {
  Alert,
  Button,
  Card,
  Spinner,
} from "react-bootstrap";

import {
  useDispatch,
  useSelector,
} from "react-redux";

import { FaInbox } from "react-icons/fa";

import {
  fetchReceivedReports,
} from "../../../redux/slices/reportSlice.js";

const ReceivedReports = () => {
  const dispatch = useDispatch();

  const {
    loading,
    error,
    featureAvailable,
  } = useSelector(
    (state) =>
      state.reports.receivedReports
  );

  useEffect(() => {
    const request = dispatch(
      fetchReceivedReports({
        page: 1,

        limit: 10,
      })
    );

    return () => {
      request.abort();
    };
  }, [dispatch]);

  return (
    <section className="report-page">
      <div className="report-page-header">
        <div>
          <h2>Received Reports</h2>

          <p className="text-muted">
            Reports shared with you by
            other doctors.
          </p>
        </div>
      </div>

      <Card className="report-card">
        <Card.Body className="p-4">
          {loading ? (
            <div className="report-loading">
              <Spinner animation="border" />

              Loading received reports...
            </div>
          ) : error ? (
            <Alert variant="danger">
              {error}

              <div className="mt-3">
                <Button
                  size="sm"
                  variant="outline-danger"
                  onClick={() =>
                    dispatch(
                      fetchReceivedReports({
                        page: 1,
                        limit: 10,
                      })
                    )
                  }
                >
                  Retry
                </Button>
              </div>
            </Alert>
          ) : featureAvailable === false ? (
            <div className="report-empty-state">
              <FaInbox size={45} />

              <h5>Report sharing is not yet available</h5>

              <p className="text-muted">
                Received medical reports will
                appear here after the report
                sharing and patient consent
                modules are enabled.
              </p>
            </div>
          ) : (
            <div className="report-empty-state">
              <FaInbox size={45} />

              <h5>No received reports</h5>
            </div>
          )}
        </Card.Body>
      </Card>
    </section>
  );
};

export default ReceivedReports;
