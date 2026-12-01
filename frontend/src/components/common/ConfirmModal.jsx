import { Modal, Button, Spinner } from "react-bootstrap";

function ConfirmModal({
  show,

  title = "Confirm Action",

  message,

  onConfirm,

  onCancel,

  loading = false,

  confirmText = "Confirm",

  variant = "danger",
}) {
  return (
    <Modal
      show={show}
      onHide={loading ? undefined : onCancel}
      centered
      backdrop={loading ? "static" : true}
      keyboard={!loading}
    >
      <Modal.Header closeButton={!loading}>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>

      <Modal.Body>{message}</Modal.Body>

      <Modal.Footer>
        <Button variant="secondary" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>

        <Button variant={variant} onClick={onConfirm} disabled={loading}>
          {loading && <Spinner size="sm" animation="border" className="me-2" />}

          {confirmText}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default ConfirmModal;
