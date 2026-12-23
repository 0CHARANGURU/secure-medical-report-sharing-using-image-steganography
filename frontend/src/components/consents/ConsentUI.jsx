import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Row,
  Spinner,
  Table,
} from "react-bootstrap";
import { consentPageKey } from "../../redux/slices/consentSlice.js";
import {
  EmergencyBadge,
  EmergencyCountdown,
} from "../emergency/EmergencyUI.jsx";

export const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
};
export const displayID = (value) =>
  typeof value === "object" && value !== null
    ? value.userId || value._id || "—"
    : value || "—";

export function ConsentStatus({ status }) {
  const colors = {
    PENDING: "secondary",
    AWAITING_CONSENT: "warning",
    APPROVED: "success",
    DENIED: "danger",
    REJECTED: "danger",
    CANCELLED: "secondary",
    REVOKED: "danger",
    EXPIRED: "secondary",
  };
  return (
    <Badge bg={colors[status] || "secondary"}>
      {String(status || "UNKNOWN").replaceAll("_", " ")}
    </Badge>
  );
}

export function LoadingConsent() {
  return (
    <div className="text-center py-5">
      <Spinner animation="border" role="status" />
      <p className="mt-2 mb-0">Loading…</p>
    </div>
  );
}

export function ConsentList({
  title,
  slot,
  thunk,
  detailPath,
  empty,
  shared = false,
}) {
  const dispatch = useDispatch();
  const { data, loading, error, pagination, key } = useSelector(
    (s) => s.consents[slot],
  );
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const limit = 10;
  const current = key === consentPageKey({ page, limit });
  useEffect(() => {
    const task = dispatch(thunk({ page, limit }));
    return () => task.abort();
  }, [dispatch, thunk, page, refresh]);

  return (
    <div className="container-fluid py-3">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h3 className="mb-0">{title}</h3>
        <Button
          variant="outline-primary"
          disabled={loading}
          onClick={() => setRefresh((n) => n + 1)}
        >
          Refresh
        </Button>
      </div>
      {!current || loading ? (
        <LoadingConsent />
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : (
        <Card className="shadow-sm border-0">
          <Card.Body>
            {!data.length ? (
              <Alert variant="info" className="mb-0">
                {empty}
                {shared && pagination?.hasNextPage
                  ? " More grants may be on the next page."
                  : ""}
              </Alert>
            ) : (
              <Table responsive hover className="align-middle mb-0">
                <thead>
                  <tr>
                    <th>Medical report</th>
                    <th>{shared ? "Patient" : "Requesting doctor"}</th>
                    <th>Status</th>
                    <th>{shared ? "Access granted" : "Requested"}</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((item) => (
                    <tr key={item._id}>
                      <td>
                        <strong>
                          {item.report?.title || "Report unavailable"}
                        </strong>
                        <div className="small text-muted">
                          {item.report?.reportType?.replaceAll("_", " ") || ""}
                        </div>
                      </td>
                      <td className="text-break">
                        {displayID(
                          shared ? item.patientId : item.requesterDoctorId,
                        )}
                      </td>
                      <td>
                        <ConsentStatus status={item.status} />

                        {shared && (
                          <>
                            <div className="mt-2">
                              <EmergencyBadge item={item} />
                            </div>

                            <div className="mt-2">
                              <EmergencyCountdown item={item} />
                            </div>
                          </>
                        )}
                      </td>
                      <td>
                        {formatDate(
                          shared ? item.accessGrantedAt : item.createdAt,
                        )}
                      </td>
                      <td>
                        <Button
                          as={Link}
                          size="sm"
                          variant="outline-primary"
                          to={detailPath + "/" + item._id}
                        >
                          View details
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card.Body>
        </Card>
      )}
      {current && !loading && !error && pagination && (
        <div className="d-flex align-items-center justify-content-between mt-3">
          <small className="text-muted">
            Page {page} of {Math.max(1, pagination.totalPages || 1)}
            {shared
              ? " · " + data.length + " accessible on this page"
              : " · " + pagination.total + " requests"}
          </small>
          <div className="d-flex gap-2">
            <Button
              size="sm"
              variant="outline-secondary"
              disabled={!pagination.hasPreviousPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline-secondary"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function useConsentDetail(slot, thunk, requestId) {
  const dispatch = useDispatch();
  const state = useSelector((s) => s.consents[slot]);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const task = dispatch(thunk(requestId));
    return () => task.abort();
  }, [dispatch, thunk, requestId, refresh]);
  return {
    data: state.key === requestId ? state.data : null,
    loading: state.key !== requestId || state.loading,
    error: state.key === requestId ? state.error : null,
    reload: () => setRefresh((n) => n + 1),
  };
}

const Field = ({ label, children }) => (
  <Col sm={6} className="mb-3">
    <div className="small text-muted">{label}</div>
    <div className="text-break">{children ?? "—"}</div>
  </Col>
);

export function ConsentSummary({ item }) {
  const report = item.report;
  return (
    <>
      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
            <h5 className="mb-0">Consent request</h5>

            <div className="d-flex align-items-center flex-wrap gap-2">
              <ConsentStatus status={item.status} />
              <EmergencyBadge item={item} />
            </div>
          </div>

          <EmergencyCountdown item={item} />
          <Row>
            <Field label="Request ID">{item._id}</Field>
            <Field label="Patient ID">{displayID(item.patientId)}</Field>
            <Field label="Requesting doctor">
              {displayID(item.requesterDoctorId)}
            </Field>
            <Field label="Source doctor">
              {displayID(item.recipientDoctorId)}
            </Field>
            <Field label="Requested at">{formatDate(item.createdAt)}</Field>
            <Field label="Doctor responded at">
              {formatDate(item.respondedAt)}
            </Field>
            <Field label="Request purpose">{item.purpose || "—"}</Field>
            <Field label="Doctor response">{item.responseMessage || "—"}</Field>
            <Field label="Consent decision date">
              {formatDate(item.consentDecidedAt)}
            </Field>
            <Field label="Access granted at">
              {formatDate(item.accessGrantedAt)}
            </Field>
            <Field label="Consent message">
              {item.consentDecisionMessage || "—"}
            </Field>
          </Row>
        </Card.Body>
      </Card>
      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <h5 className="mb-3">Selected medical report</h5>
          {report ? (
            <Row>
              <Field label="Title">{report.title}</Field>
              <Field label="Type">
                {report.reportType?.replaceAll("_", " ")}
              </Field>
              <Field label="Filename">{report.originalFileName}</Field>
              <Field label="Size">
                {Number.isFinite(report.fileSize)
                  ? (report.fileSize / 1024).toFixed(2) + " KiB"
                  : "—"}
              </Field>
              <Field label="Report status">{report.status}</Field>
              <Field label="Uploaded at">{formatDate(report.createdAt)}</Field>
              <Field label="Description">{report.description || "—"}</Field>
            </Row>
          ) : (
            <Alert variant="warning" className="mb-0">
              The selected report is unavailable.
            </Alert>
          )}
        </Card.Body>
      </Card>
    </>
  );
}
