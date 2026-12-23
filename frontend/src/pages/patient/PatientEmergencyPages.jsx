import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import { Alert, Badge, Button, Card, Form, Modal, Spinner, Table } from "react-bootstrap";
import { toast } from "react-toastify";
import {
  fetchEmergencyHistory, fetchEmergencyNotifications, fetchEmergencyDetails,
  fetchEmergencyUnreadCount, markEmergencyRead, cancelEmergency,
} from "../../redux/slices/emergencySlice.js";
import { EmergencyBadge, EmergencyCountdown, emergencyStatus,
  isEmergencyActive, useEmergencyClock } from "../../components/emergency/EmergencyUI.jsx";

const base = "/patient/emergencies";
const date = value => value && Number.isFinite(Date.parse(value))
  ? new Date(value).toLocaleString() : "—";
const person = value => typeof value === "object" && value
  ? [value.name, value.userId].filter(Boolean).join(" · ") || "Unavailable"
  : value || "Unavailable";

function Loading() {
  return <div className="text-center py-4"><Spinner animation="border" role="status" />
    <p className="mt-2">Loading emergency activity…</p></div>;
}

function EmergencyList({ unread = false }) {
  const dispatch = useDispatch();
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const slot = useSelector(s => s.emergencies[unread ? "notifications" : "history"]);
  const now = useEmergencyClock();
  const thunk = unread ? fetchEmergencyNotifications : fetchEmergencyHistory;

  useEffect(() => {
    const task = dispatch(thunk({ page, limit: 10 }));
    return () => task.abort();
  }, [dispatch, thunk, page, refresh]);

  const current = slot.key === String(page);
  const totalPages = slot.pagination?.totalPages || 0;
  return <div className="container-fluid py-3">
    <div className="d-flex justify-content-between flex-wrap gap-2 mb-3">
      <h3>{unread ? "Emergency notifications" : "Emergency history"}</h3>
      <div className="d-flex gap-2 flex-wrap">
        <Button variant="outline-secondary" onClick={() => setRefresh(n => n + 1)}>Refresh</Button>
        <Button as={Link} variant="outline-primary" to={unread ? base : base + "/notifications"}>
          {unread ? "View all history" : "Unread notifications"}
        </Button>
      </div>
    </div>
    <Alert variant="info">Emergency access requires doctor authorization, is time-limited,
      and can be cancelled by you. Previously delivered files cannot be recalled.</Alert>
    {!current || slot.loading ? <Loading /> : slot.error ? <Alert variant="danger">{slot.error}</Alert> :
      !slot.data.length ? <Alert variant="secondary">No {unread ? "unread notifications" : "emergency requests"} on this page.</Alert> :
      <Card className="border-0 shadow-sm">
        <Table responsive hover className="align-middle mb-0">
          <thead><tr><th>Requesting doctor</th><th>Authorizing doctor</th>
            <th>Purpose</th><th>Status</th><th>Created</th><th>Action</th></tr></thead>
          <tbody>{slot.data.map(item => <tr key={item._id}>
            <td>{person(item.requesterDoctorId)}</td><td>{person(item.recipientDoctorId)}</td>
            <td>{item.purpose || "—"}</td>
            <td><div className="mb-1"><Badge bg="secondary">{emergencyStatus(item, now)}</Badge></div>
              <EmergencyBadge item={item} />
              {item.isNotificationUnread && <Badge bg="danger" className="ms-1">Unread</Badge>}
              <EmergencyCountdown item={item} /></td>
            <td>{date(item.createdAt)}</td>
            <td><Button as={Link} size="sm" variant="outline-primary" to={base + "/" + item._id}>View details</Button></td>
          </tr>)}</tbody>
        </Table>
      </Card>}
    {current && !slot.loading && !slot.error && <div className="d-flex align-items-center gap-3 mt-3">
      <Button size="sm" variant="outline-secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
      <span>Page {page} of {Math.max(totalPages, 1)}</span>
      <Button size="sm" variant="outline-secondary" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
    </div>}
  </div>;
}

export function EmergencyHistory() { return <EmergencyList key="history" />; }
export function EmergencyNotifications() { return <EmergencyList key="notifications" unread />; }

export function EmergencyDetails() {
  const { requestId } = useParams();
  return <EmergencyDetailBody key={requestId} requestId={requestId} />;
}

function EmergencyDetailBody({ requestId }) {
  const dispatch = useDispatch();
  const detail = useSelector(s => s.emergencies.detail);
  const mutation = useSelector(s => s.emergencies.mutation);
  const now = useEmergencyClock();
  const [confirm, setConfirm] = useState(false);
  const [reason, setReason] = useState("");
  const [flagForReview, setFlag] = useState(false);
  const [actionError, setActionError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const action = useRef(null);
  const active = useRef(true);

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; action.current?.abort(); };
  }, []);
  useEffect(() => {
    const task = dispatch(fetchEmergencyDetails(requestId));
    return () => task.abort();
  }, [dispatch, requestId, refresh]);

  const item = detail.key === requestId ? detail.data : null;
  const pending = item?.status === "PENDING" && item?.isActive === true;
  const cancellable = pending || isEmergencyActive(item, now);
  const busy = mutation.loading;

  const run = async (thunk, args, success) => {
    if (action.current) return;
    setActionError("");
    const task = dispatch(thunk(args));
    action.current = task;
    try {
      await task.unwrap();
      if (!active.current || action.current !== task) return;
      setConfirm(false);
      toast.success(success);
      dispatch(fetchEmergencyUnreadCount());
    } catch (error) {
      if (!active.current || action.current !== task) return;
      setActionError(typeof error === "string" ? error : error?.message || "Action failed");
      setRefresh(n => n + 1);
    } finally { if (action.current === task) action.current = null; }
  };

  if (detail.key !== requestId || detail.loading) return <Loading />;
  if (!item || detail.error) return <div className="p-3">
    <Alert variant="danger">{detail.error || "Emergency request unavailable"}</Alert>
    <Button as={Link} to={base}>Back</Button></div>;

  return <div className="container-fluid py-3">
    <div className="d-flex justify-content-between flex-wrap gap-2 mb-3">
      <h3>Emergency request details</h3>
      <div className="d-flex gap-2">
        <Button variant="outline-secondary" disabled={busy} onClick={() => setRefresh(n => n + 1)}>Refresh</Button>
        <Button as={Link} variant="outline-primary" to={base}>Back to history</Button>
      </div>
    </div>
    {actionError && <Alert variant="danger">{actionError}</Alert>}
    <Card className="border-0 shadow-sm mb-3"><Card.Body>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <Badge bg="secondary">{emergencyStatus(item, now)}</Badge>
        <EmergencyBadge item={item} />
        {item.flaggedForReview && <Badge bg="warning" text="dark">Flagged for review</Badge>}
      </div>
      <EmergencyCountdown item={item} />
      <dl className="row mt-3 mb-0">
        {[
          ["Requesting doctor", person(item.requesterDoctorId)],
          ["Authorizing doctor", person(item.recipientDoctorId)],
          ["Purpose", item.purpose],
          ["Emergency justification", item.emergencyReason],
          ["Doctor response", item.responseMessage],
          ["Created", date(item.createdAt)],
          ["Emergency authorized", date(item.emergencyApprovedAt)],
          ["Patient consent", item.consentBypassed ? "Bypassed (not approved)" : "Not bypassed"],
          ["Access expires", date(item.accessExpiresAt)],
          ["Cancellation", date(item.cancelledAt)],
          ["Revocation", date(item.revokedAt)],
          ["Cancellation reason", item.revocationReason],
          ["Notification read", date(item.emergencyNotificationReadAt)],
        ].map(([label, value]) => <div key={label} className="row mb-2">
          <dt className="col-md-4">{label}</dt><dd className="col-md-8 mb-0 text-break">{value || "—"}</dd>
        </div>)}
      </dl>
    </Card.Body></Card>
    <div className="d-flex flex-wrap gap-2">
      {item.isNotificationUnread && <Button variant="outline-primary" disabled={busy}
        onClick={() => run(markEmergencyRead, requestId, "Notification marked as read")}>Mark as read</Button>}
      {cancellable && <Button variant="danger" disabled={busy}
        onClick={() => { setReason(""); setFlag(false); setActionError(""); setConfirm(true); }}>
        {pending ? "Cancel emergency request" : "Revoke emergency access"}
      </Button>}
    </div>
    <Modal show={confirm} onHide={() => { if (!busy) setConfirm(false); }} centered backdrop={busy ? "static" : true}>
      <Modal.Header closeButton={!busy}><Modal.Title>{pending ? "Cancel request?" : "Revoke emergency access?"}</Modal.Title></Modal.Header>
      <Form onSubmit={e => { e.preventDefault(); if (!cancellable || busy) return;
        run(cancelEmergency, { requestId, reason: reason.trim(), flagForReview }, "Emergency access cancelled"); }}>
        <Modal.Body>
          <Alert variant="warning">This prevents future authorized retrieval. It does not erase downloaded copies.</Alert>
          {!cancellable && <Alert variant="secondary">This request is no longer cancellable. Refresh its status.</Alert>}
          <Form.Group controlId="emergency-cancel-reason"><Form.Label>Reason (optional)</Form.Label>
            <Form.Control as="textarea" rows={3} value={reason} maxLength={500}
              disabled={busy} onChange={e => setReason(e.target.value)} /></Form.Group>
          <Form.Check className="mt-3" id="emergency-review" checked={flagForReview} disabled={busy}
            onChange={e => setFlag(e.target.checked)} label="Flag for administrator review" />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" disabled={busy} onClick={() => setConfirm(false)}>Back</Button>
          <Button type="submit" variant="danger" disabled={busy || !cancellable}>{busy ? "Processing…" : "Confirm cancellation"}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  </div>;
}