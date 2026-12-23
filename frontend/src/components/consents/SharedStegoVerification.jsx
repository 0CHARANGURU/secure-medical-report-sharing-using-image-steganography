import { useEffect, useRef, useState } from "react";
import { Alert, Badge, Button, Card, Modal, Spinner } from "react-bootstrap";
import api from "../../services/api.js";
import { getConsentError } from "../../services/consentService.js";

const objectId = (value) => typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);

const sha256 = async (blob) => {
  if (!globalThis.crypto?.subtle) return null;
  const bytes = await blob.arrayBuffer();
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
};

export default function SharedStegoVerification({ requestId, reportId }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState(null);
  const [error, setError] = useState("");
  const requestRef = useRef(null);
  const urlRef = useRef(null);
  const mounted = useRef(true);

  const cleanup = () => {
    requestRef.current?.abort();
    requestRef.current = null;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  };

  useEffect(() => {
    mounted.current = true;
    setOpen(false);
    setLoading(false);
    setImage(null);
    setError("");
    return () => {
      mounted.current = false;
      cleanup();
    };
  }, [requestId, reportId]);

  const close = () => {
    cleanup();
    setOpen(false);
    setLoading(false);
    setImage(null);
    setError("");
  };

  const verify = async () => {
    if (requestRef.current) return;
    if (!objectId(requestId) || !objectId(reportId)) {
      setOpen(true);
      setError("Invalid shared report identifiers.");
      return;
    }

    cleanup();
    setOpen(true);
    setLoading(true);
    setImage(null);
    setError("");

    const controller = new AbortController();
    requestRef.current = controller;
    const isCurrent = () => mounted.current &&
      requestRef.current === controller && !controller.signal.aborted;

    try {
      const response = await api.get(
        "/consents/shared-reports/" + requestId + "/" + reportId + "/stego/preview",
        { responseType: "blob", signal: controller.signal },
      );

      if (!isCurrent()) return;

      const blob = response.data;
      const mime = String(response.headers["content-type"] || "").split(";")[0];
      const storedHash = String(response.headers["x-stego-sha256"] || "").trim().toLowerCase();
      const serverVerified = String(response.headers["x-integrity-verified"] || "").toLowerCase() === "true";

      if (!(blob instanceof Blob) || mime !== "image/png" || blob.size === 0) {
        throw new Error("Invalid steganographic image response.");
      }
      if (!serverVerified || !/^[a-f0-9]{64}$/.test(storedHash)) {
        throw new Error("Server integrity verification is missing.");
      }

      const localHash = await sha256(blob);
      if (!isCurrent()) return;

      if (localHash !== null && localHash !== storedHash) {
        throw new Error("Browser SHA-256 mismatch. Image was not displayed.");
      }

      const url = URL.createObjectURL(new Blob([blob], { type: "image/png" }));
      urlRef.current = url;
      setImage({ url, storedHash, localHash, bytes: blob.size });
    } catch (err) {
      const message = await getConsentError(err, "Steganographic image verification failed");
      if (isCurrent()) setError(message);
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        if (mounted.current) setLoading(false);
      }
    }
  };

  return <>
    <Card className="border-0 shadow-sm mt-3">
      <Card.Body>
        <h5>Steganographic image verification</h5>
        <p className="text-muted">View and verify the original encrypted carrier image for this approved report.</p>
        <Button variant="outline-primary" disabled={loading} onClick={verify}>
          {loading ? "Verifying…" : "Verify and view stego image"}
        </Button>
      </Card.Body>
    </Card>
    <Modal show={open} onHide={close} size="xl" centered scrollable>
      <Modal.Header closeButton><Modal.Title>Steganographic image verification</Modal.Title></Modal.Header>
      <Modal.Body>
        {loading && <div className="text-center py-4">
          <Spinner animation="border" role="status" />
          <p className="mt-2 mb-0">Retrieving and verifying original PNG…</p>
        </div>}
        {error && <Alert variant="danger">{error}</Alert>}
        {image && <>
          <Alert variant="success">
            Server SHA-256, PNG signature and file size verified.
            {image.localHash && " Browser SHA-256 also matches."}
          </Alert>
          {!image.localHash && <Alert variant="warning">
            Browser SHA-256 is unavailable. Use localhost or HTTPS for independent verification.
          </Alert>}
          <img src={image.url} alt="Verified original steganographic carrier image"
            className="img-fluid d-block mx-auto border rounded mb-3"
            style={{ maxHeight: "65vh" }} />
          <dl className="row mb-0">
            <dt className="col-sm-4">Format</dt><dd className="col-sm-8">PNG (original)</dd>
            <dt className="col-sm-4">Size</dt><dd className="col-sm-8">{(image.bytes / 1024).toFixed(2)} KiB</dd>
            <dt className="col-sm-4">Technique</dt><dd className="col-sm-8">LSB steganography</dd>
            <dt className="col-sm-4">Encryption</dt><dd className="col-sm-8">AES-256-GCM</dd>
            <dt className="col-sm-4">Stored SHA-256</dt><dd className="col-sm-8 text-break"><code>{image.storedHash}</code></dd>
            <dt className="col-sm-4">Browser SHA-256</dt><dd className="col-sm-8 text-break">
              {image.localHash ? <code>{image.localHash}</code> : "Not available"}
            </dd>
            <dt className="col-sm-4">Integrity</dt><dd className="col-sm-8">
              <Badge bg="success">{image.localHash ? "Server and browser verified" : "Server verified"}</Badge>
            </dd>
          </dl>
          <p className="small text-muted mt-3 mb-0">A matching hash verifies that the carrier bytes match the stored hash. It does not independently prove patient consent or decrypt the hidden report.</p>
        </>}
      </Modal.Body>
      <Modal.Footer><Button variant="secondary" onClick={close}>Close</Button></Modal.Footer>
    </Modal>
  </>;
}