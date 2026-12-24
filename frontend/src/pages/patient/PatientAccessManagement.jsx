import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { Alert, Badge, Button, Card, Container, Form, Modal, Spinner, Table } from "react-bootstrap";
import { toast } from "react-toastify";
import {
  fetchPatientAccessGrants, revokePatientAccess,
} from "../../redux/slices/accessRevocationSlice.js";
import {
  clearEmergencyState, fetchEmergencyUnreadCount,
} from "../../redux/slices/emergencySlice.js";

const date = value => value && Number.isFinite(Date.parse(value))
  ? new Date(value).toLocaleString() : "—";
const person = value => value && typeof value === "object"
  ? [value.name, value.userId].filter(Boolean).join(" · ") || "Unavailable"
  : value || "Unavailable";
const entityId = value => value && typeof value === "object" ? value._id : value;
const isEmergency = item => item?.isEmergency === true || item?.consentBypassed === true
  || item?.status === "EMERGENCY_GRANTED";

function permissionStatus(item, now) {
  if (item?.status === "REVOKED" || item?.revokedAt) return "REVOKED";
  if (item?.status === "EXPIRED" || item?.expiredAt || item?.effectiveStatus === "EXPIRED") return "EXPIRED";
  if (item?.status === "CANCELLED") return "CANCELLED";
  if (isEmergency(item) && Number.isFinite(Date.parse(item.accessExpiresAt)) &&
      Date.parse(item.accessExpiresAt) <= now) return "EXPIRED";
  if (["APPROVED", "EMERGENCY_GRANTED"].includes(item?.status) &&
      item?.isActive === true && item?.canRevoke === true) {
    if (isEmergency(item) && !Number.isFinite(Date.parse(item.accessExpiresAt))) return "INACTIVE";
    return "ACTIVE";
  }
  return "INACTIVE";
}

const statusStyle = {
  ACTIVE: ["success", "Active"], REVOKED: ["danger", "Revoked"],
  EXPIRED: ["secondary", "Expired"], CANCELLED: ["secondary", "Cancelled"],
  INACTIVE: ["secondary", "Inactive"],
};

const notificationText = {
  submitted: "Email notifications were submitted to the mail server; inbox delivery is not confirmed.",
  partial: "Some email notifications could not be submitted. Access is still revoked.",
  unavailable: "Email notification was unavailable. Access is still revoked.",
};

function RevokeModal({ item, now, busy, error, onHide, onConfirm }) {
  const [reason, setReason] = useState("");
  const [flag, setFlag] = useState(false);
  const emergency = item.revocationMode === "emergency";
  const allowed = permissionStatus(item, now) === "ACTIVE"
    && ["normal", "emergency"].includes(item.revocationMode);
  return (
    <Modal show centered onHide={busy ? undefined : onHide} backdrop={busy ? "static" : true}
      keyboard={!busy} aria-labelledby="revoke-access-title">
      <Form onSubmit={e => {
        e.preventDefault();
        if (allowed && !busy) onConfirm({ reason: reason.trim(), flagForReview: emergency && flag });
      }}>
        <Modal.Header closeButton={!busy}>
          <Modal.Title id="revoke-access-title">
            {emergency ? "Revoke emergency access?" : "Revoke report access?"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>Withdraw this permission from <strong>{person(item.requesterDoctorId)}</strong>.</p>
          <Alert variant="warning">
            This blocks future retrieval through the portal. Previously downloaded files cannot be recalled.
          </Alert>
          {!allowed && <Alert variant="secondary">This permission is no longer revocable. Refresh its status.</Alert>}
          {error && <Alert variant="danger">{error}</Alert>}
          <Form.Group controlId="revoke-access-reason">
            <Form.Label>Reason (optional)</Form.Label>
            <Form.Control as="textarea" rows={3} value={reason} maxLength={500}
              disabled={busy} onChange={e => setReason(e.target.value)} />
            <Form.Text>{reason.length}/500 characters</Form.Text>
          </Form.Group>
          {emergency && <Form.Check className="mt-3" id="revoke-flag-review"
            label="Flag for administrator review" checked={flag} disabled={busy}
            onChange={e => setFlag(e.target.checked)} />}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={busy}>Cancel</Button>
          <Button variant="danger" type="submit" disabled={busy || !allowed}>
            {busy ? "Revoking…" : "Confirm revocation"}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

function AccessHistory({ ownerId }) {
  const dispatch = useDispatch();
  const store = useStore();
  const state = useSelector(s => s.accessRevocation);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [filter, setFilter] = useState("ALL");
  const [refresh, setRefresh] = useState(0);
  const [now, setNow] = useState(Date.now);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const taskRef = useRef(null);
  const mounted = useRef(true);

  const reload = () => setRefresh(n => n + 1);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      taskRef.current?.abort();
      taskRef.current = null;
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const registered = Boolean(state);
  const busy = state?.ownerId === ownerId && state.mutation.loading;

  useEffect(() => {
    if (!registered || busy) return;
    const task = dispatch(fetchPatientAccessGrants({ ownerId, page, limit }));
    return () => task.abort();
  }, [dispatch, ownerId, page, limit, refresh, busy, registered]);

  useEffect(() => {
    const onFocus = () => {
      setNow(Date.now());
      if (!taskRef.current) setRefresh(n => n + 1);
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const current = state?.ownerId === ownerId && state.list.page === page && state.list.limit === limit;
  const list = current ? state.list : null;
  const entries = list?.data ?? [];
  const pagination = list?.pagination;
  const filtered = useMemo(() => entries.filter(item =>
    filter === "ALL" || permissionStatus(item, now) === filter), [entries, filter, now]);

  useEffect(() => {
    const max = Math.max(1, pagination?.totalPages ?? 1);
    if (pagination && !list?.loading && page > max) setPage(max);
  }, [pagination, list?.loading, page]);

  const confirm = async ({ reason, flagForReview }) => {
    if (!selected || taskRef.current || busy || permissionStatus(selected, Date.now()) !== "ACTIVE") return;
    setActionError("");
    setNotice("");
    const mode = selected.revocationMode;
    const task = dispatch(revokePatientAccess({
      ownerId, requestId: selected._id, mode, reason, flagForReview,
    }));
    taskRef.current = task;
    const sameSession = () => {
      const user = store.getState().auth?.user;
      return mounted.current && taskRef.current === task && user?.role === "patient"
        && String(user._id ?? user.id ?? "") === ownerId;
    };
    try {
      const result = await task.unwrap();
      if (!sameSession()) return;
      setSelected(null);
      toast.success("Report access revoked");
      setNotice(notificationText[result.notification] || "Report access has been revoked.");
      if (mode === "emergency") {
        dispatch(clearEmergencyState());
        dispatch(fetchEmergencyUnreadCount());
      }
    } catch (error) {
      if (!sameSession()) return;
      setSelected(null);
      setActionError(typeof error === "string" ? error : error?.message || "Revocation result not confirmed");
    } finally {
      if (taskRef.current === task) {
        if (sameSession()) reload();
        taskRef.current = null;
      }
    }
  };

  if (!state) return <Alert variant="danger">Register accessRevocation in the Redux store.</Alert>;
  const loading = !current || list?.loading;
  const pageCount = Math.max(1, pagination?.totalPages ?? 1);

  return (
    <Container fluid className="py-4">
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-4">
        <div><h3 className="mb-1">Report access management</h3>
          <p className="text-muted mb-0">Review and withdraw permission to retrieve your shared reports.</p>
        </div>
        <Button variant="outline-primary" disabled={busy || loading}
          onClick={reload}>Refresh history</Button>
      </div>

      <Alert variant="info">Normal and emergency permissions are listed here. Revoking a grant does not delete your report or previously downloaded copies.</Alert>
      {notice && <Alert variant="success" dismissible onClose={() => setNotice("")}>{notice}</Alert>}
      {actionError && <Alert variant="danger" dismissible onClose={() => setActionError("")}>{actionError} Check the refreshed history before trying again.</Alert>}

      <Card className="border-0 shadow-sm mb-3">
        <Card.Body className="d-flex flex-wrap gap-3 align-items-end">
          <Form.Group controlId="grant-filter">
            <Form.Label>Status on this page</Form.Label>
            <Form.Select value={filter} disabled={busy} onChange={e => setFilter(e.target.value)}>
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="REVOKED">Revoked</option>
              <option value="EXPIRED">Expired</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="INACTIVE">Inactive</option>
            </Form.Select>
          </Form.Group>
          <Form.Group controlId="grant-limit">
            <Form.Label>Rows per page</Form.Label>
            <Form.Select value={limit} disabled={busy} onChange={e => {
              setLimit(Number(e.target.value)); setPage(1);
            }}>
              {[10, 20, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
            </Form.Select>
          </Form.Group>
          {pagination && <div className="ms-auto text-muted small">
            {pagination.total} total permissions · {filtered.length} shown on this page
          </div>}
        </Card.Body>
      </Card>

      {busy || loading ? <div className="text-center py-5">
        <Spinner animation="border" role="status" /><p className="mt-2">{busy ? "Applying revocation…" : "Loading access history…"}</p>
      </div> : list?.error ? <Alert variant="danger">
        {list.error} <Button size="sm" variant="outline-danger" onClick={reload}>Retry</Button>
      </Alert> : filtered.length === 0 ? <Alert variant="secondary">
        {entries.length ? "No matching permissions on this page." : "No report access permissions found on this page."}
      </Alert> : (
        <Card className="border-0 shadow-sm">
          <Table responsive hover className="align-middle mb-0">
            <thead><tr><th>Report reference</th><th>Requesting doctor</th><th>Report-owning doctor</th>
              <th>Access</th><th>Permission history</th><th>Action</th></tr></thead>
            <tbody>{filtered.map(item => {
              const status = permissionStatus(item, now);
              const [variant, label] = statusStyle[status];
              const allow = status === "ACTIVE" && ["normal", "emergency"].includes(item.revocationMode);
              return <tr key={item._id}>
                <td><code className="text-break">{entityId(item.reportId) || "—"}</code></td>
                <td>{person(item.requesterDoctorId)}</td><td>{person(item.recipientDoctorId)}</td>
                <td><Badge bg={variant}>{label}</Badge><div className="mt-1 small text-muted">
                  {isEmergency(item) ? "Emergency" : "Normal consent"}</div></td>
                <td className="small">
                  <div>Granted: {date(item.accessGrantedAt)}</div>
                  {isEmergency(item) && <div>Expires: {date(item.accessExpiresAt)}</div>}
                  {item.revokedAt && <div>Revoked: {date(item.revokedAt)}</div>}
                  {item.revocationReason && <div className="text-break">Reason: {item.revocationReason}</div>}
                </td>
                <td>{allow ? <Button size="sm" variant="outline-danger" disabled={busy}
                  onClick={() => { setSelected(item); setActionError(""); setNotice(""); }}>
                  Revoke access
                </Button> : <span className="text-muted small">No action</span>}</td>
              </tr>;
            })}</tbody>
          </Table>
        </Card>
      )}
      {!loading && pagination && <div className="d-flex align-items-center gap-3 mt-3">
        <Button variant="outline-secondary" size="sm" disabled={busy || page <= 1}
          onClick={() => setPage(p => p - 1)}>Previous</Button>
        <span>Page {page} of {pageCount}</span>
        <Button variant="outline-secondary" size="sm" disabled={busy || page >= pageCount}
          onClick={() => setPage(p => p + 1)}>Next</Button>
      </div>}

      {selected && <RevokeModal key={selected._id} item={selected} now={now} busy={busy}
        error={actionError} onHide={() => { if (!busy) setSelected(null); }} onConfirm={confirm} />}
    </Container>
  );
}

export default function PatientAccessManagement() {
  const user = useSelector(s => s.auth?.user);
  const ownerId = String(user?._id ?? user?.id ?? "");
  if (user?.role !== "patient" || !ownerId) {
    return <Alert variant="danger">Patient account required.</Alert>;
  }
  return <AccessHistory key={ownerId} ownerId={ownerId} />;
}