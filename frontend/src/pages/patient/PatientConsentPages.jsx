import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import { Alert, Button, Form, Modal, Spinner } from "react-bootstrap";
import { toast } from "react-toastify";
import {
  fetchPendingConsents,
  fetchConsentHistory,
  fetchConsentDetails,
  decideConsent,
} from "../../redux/slices/consentSlice.js";
import {
  ConsentList,
  ConsentSummary,
  LoadingConsent,
  useConsentDetail,
} from "../../components/consents/ConsentUI.jsx";

const path = "/patient/consents";

export function ConsentRequests() {
  return (
    <ConsentList
      title="Pending consent requests"
      slot="pending"
      thunk={fetchPendingConsents}
      detailPath={path}
      empty="No medical report requests are awaiting your consent."
    />
  );
}

export function ConsentHistory() {
  return (
    <ConsentList
      title="Consent history"
      slot="history"
      thunk={fetchConsentHistory}
      detailPath={path}
      empty="You have not made any consent decisions."
    />
  );
}

export function ConsentDetails() {
  const { requestId } = useParams();
  return <ConsentDetailsContent key={requestId} requestId={requestId} />;
}

function ConsentDetailsContent({ requestId }) {
  const dispatch = useDispatch();
  const {
    data: item,
    loading,
    error,
    reload,
  } = useConsentDetail("patientDetail", fetchConsentDetails, requestId);
  const mutation = useSelector((s) => s.consents.decision);
  const busy = mutation.loading && mutation.key === requestId;
  const [decision, setDecision] = useState(null);
  const [message, setMessage] = useState("");
  const inFlight = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    setDecision(null);
    setMessage("");
    return () => {
      mounted.current = false;
    };
  }, []);

  const begin = (value) => {
    setMessage("");
    setDecision(value);
  };
  const close = () => {
    if (!inFlight.current) setDecision(null);
  };
  const submit = async () => {
    if (inFlight.current || !decision || message.length > 500) return;
    inFlight.current = true;
    const approved = decision === "approve";
    try {
      await dispatch(
        decideConsent({
          requestId,
          decision,
          message: message.trim(),
        }),
      ).unwrap();
      if (!mounted.current) return;
      setDecision(null);
      toast.success(
        approved ? "Patient consent approved" : "Patient consent denied",
      );
      reload();
    } catch (error) {
      if (mounted.current) {
        toast.error(
          typeof error === "string" ? error : "Unable to save consent",
        );
        setDecision(null);
        reload();
      }
    } finally {
      inFlight.current = false;
    }
  };

  if (loading) return <LoadingConsent />;
  if (error || !item)
    return (
      <div className="p-3">
        <Alert variant="danger">{error || "Consent request unavailable"}</Alert>
        <Button as={Link} to={path} variant="outline-secondary">
          Back to requests
        </Button>
      </div>
    );

  const pending = item.status === "AWAITING_CONSENT" && item.isActive;
  return (
    <div className="container-fluid py-3">
      <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
        <h3 className="mb-0">Consent details</h3>
        <div className="d-flex gap-2">
          <Button as={Link} to={path + "/history"} variant="outline-secondary">
            History
          </Button>
          <Button as={Link} to={path} variant="outline-primary">
            Pending requests
          </Button>
        </div>
      </div>
      <ConsentSummary item={item} />
      {pending ? (
        <>
          <Alert variant="info">
            Approval allows the requesting doctor to retrieve this specific
            medical report. Denial blocks that sharing request.
          </Alert>
          <div className="d-flex flex-wrap gap-2">
            <Button
              variant="success"
              disabled={busy || !item.report || item.report.status !== "active"}
              onClick={() => begin("approve")}
            >
              Approve sharing
            </Button>
            <Button
              variant="outline-danger"
              disabled={busy}
              onClick={() => begin("deny")}
            >
              Deny sharing
            </Button>
          </div>
        </>
      ) : (
        <Alert variant="secondary">
          This consent request is no longer awaiting a decision.
        </Alert>
      )}
      <Modal
        show={Boolean(decision)}
        onHide={close}
        backdrop={busy ? "static" : true}
        keyboard={!busy}
        centered
      >
        <Modal.Header closeButton={!busy}>
          <Modal.Title>
            {decision === "approve" ? "Confirm approval" : "Confirm denial"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>
            {decision === "approve"
              ? "Allow the requesting doctor to access the selected medical report and its associated encrypted steganographic image for integrity verification?"
              : "Deny sharing this medical report with the requesting doctor?"}
          </p>
          <Form.Group controlId="consentMessage">
            <Form.Label>Optional message</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={message}
              maxLength={500}
              disabled={busy}
              onChange={(e) => setMessage(e.target.value)}
            />
            <Form.Text>{message.length}/500</Form.Text>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" disabled={busy} onClick={close}>
            Cancel
          </Button>
          <Button
            variant={decision === "approve" ? "success" : "danger"}
            disabled={busy}
            onClick={submit}
          >
            {busy ? (
              <>
                <Spinner size="sm" animation="border" /> Saving…
              </>
            ) : (
              "Confirm"
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
