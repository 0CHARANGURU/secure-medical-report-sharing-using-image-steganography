import { useEffect, useState } from "react";
import { Alert, Badge, Button, Form } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchEmergencyUnreadCount } from "../../redux/slices/emergencySlice.js";

export const EMERGENCY_REASON_MIN = 20;
export const EMERGENCY_REASON_MAX = 1000;

export function emergencyPayload(isEmergency, emergencyReason) {
  if (typeof isEmergency !== "boolean") throw new Error("Invalid emergency flag");
  const reason = String(emergencyReason ?? "").trim();
  if (isEmergency && (reason.length < EMERGENCY_REASON_MIN || reason.length > EMERGENCY_REASON_MAX)) {
    throw new Error("Emergency reason must contain 20–1000 characters");
  }
  return { isEmergency, emergencyReason: isEmergency ? reason : "" };
}

export function EmergencyRequestFields({ isEmergency, emergencyReason, onChange, disabled = false }) {
  return <div className="border rounded p-3 my-3">
    <Form.Check type="switch" id="emergency-request-toggle"
      label="Emergency medical report request" checked={isEmergency}
      disabled={disabled} onChange={e => onChange({
        isEmergency: e.target.checked,
        emergencyReason: e.target.checked ? emergencyReason : "",
      })} />
    {isEmergency && <>
      <Alert variant="warning" className="mt-3">
        Doctor B must review this justification. Once accepted, temporary access
        bypasses prior patient consent and creates a patient notification.
      </Alert>
      <Form.Group controlId="emergency-request-reason">
        <Form.Label>Emergency justification *</Form.Label>
        <Form.Control as="textarea" rows={4} required minLength={20} maxLength={1000}
          disabled={disabled} value={emergencyReason}
          onChange={e => onChange({ isEmergency: true, emergencyReason: e.target.value })}
          placeholder="Explain the urgent need for this specific report" />
        <Form.Text>{emergencyReason.trim().length}/1000 characters (minimum 20)</Form.Text>
      </Form.Group>
    </>}
  </div>;
}

export function useEmergencyClock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 1000);
    window.addEventListener("focus", tick);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", tick); };
  }, []);
  return now;
}

export const isEmergencyActive = (item, now = Date.now()) => {
  const expiry = Date.parse(item?.accessExpiresAt ?? "");
  return item?.isEmergency === true && item?.consentBypassed === true &&
    item?.status === "EMERGENCY_GRANTED" && item?.isActive === true &&
    !item?.revokedAt && Number.isFinite(expiry) && expiry > now;
};

export function emergencyStatus(item, now = Date.now()) {
  if (item?.status === "EMERGENCY_GRANTED" &&
      Number.isFinite(Date.parse(item?.accessExpiresAt ?? "")) &&
      Date.parse(item.accessExpiresAt) <= now) return "EXPIRED";
  return item?.effectiveStatus || item?.status || "UNKNOWN";
}

export function EmergencyBadge({ item }) {
  const now = useEmergencyClock();
  if (!item?.isEmergency) return null;
  const status = emergencyStatus(item, now);
  return <span className="d-inline-flex flex-wrap gap-1">
    <Badge bg="danger">Emergency</Badge>
    {item.consentBypassed && <Badge bg="warning" text="dark">Consent bypassed</Badge>}
    {status === "EXPIRED" && <Badge bg="secondary">Expired</Badge>}
  </span>;
}

export function EmergencyCountdown({ item }) {
  const now = useEmergencyClock();
  if (!item?.isEmergency || item.status !== "EMERGENCY_GRANTED") return null;
  if (!isEmergencyActive(item, now)) return <Badge bg="secondary">Access expired or unavailable</Badge>;
  const secs = Math.max(0, Math.ceil((Date.parse(item.accessExpiresAt) - now) / 1000));
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  const clock = [h, m, s].map(n => String(n).padStart(2, "0")).join(":");
  return <div className="small text-danger fw-semibold">
    Access remaining: <span style={{ fontVariantNumeric: "tabular-nums" }}>{clock}</span>
  </div>;
}

export function EmergencyRequestNotice({ item }) {
  if (!item?.isEmergency) return null;
  return <Alert variant="warning" className="mt-3">
    <EmergencyBadge item={item} />
    <p className="mb-1 mt-2"><strong>Justification:</strong> {item.emergencyReason || "Not available"}</p>
    {item.status === "PENDING" && <p className="mb-0">
      Accept only after reviewing the emergency and selecting the correct report.
      Acceptance grants time-limited access without prior patient consent.
    </p>}
    <EmergencyCountdown item={item} />
  </Alert>;
}

export function EmergencyNotificationBell() {
  const dispatch = useDispatch();
  const user = useSelector(state => state.auth.user);
  const count = useSelector(state => state.emergencies.unreadCount);
  const owner = user?._id || user?.id || user?.userId;
  useEffect(() => {
    if (user?.role !== "patient" || !owner) return;
    let task = null;
    const load = () => {
      task?.abort();
      task = dispatch(fetchEmergencyUnreadCount());
    };
    load();
    const timer = window.setInterval(load, 30000);
    window.addEventListener("focus", load);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", load); task?.abort(); };
  }, [dispatch, owner, user?.role]);
  if (user?.role !== "patient") return null;
  return <Button as={Link} to="/patient/emergencies/notifications" variant="outline-danger" size="sm">
    Emergency notifications {count.error ? "—" : count.data == null ? "" :
      <Badge bg="danger" className="ms-1">{count.data}</Badge>}
  </Button>;
}