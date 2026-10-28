import { useState } from "react";
import Modal from "react-bootstrap/Modal";
import Button from "react-bootstrap/Button";

const ConfirmModal = ({
  show,
  title,
  children,
  confirmLabel = "Aceptar",
  confirmVariant = "primary",
  cancelLabel = "Cancelar",
  onConfirm,
  onCancel,
}) => {
  const [shown, setShown] = useState({ title, children, confirmLabel, confirmVariant });

  if (
    show &&
    (shown.title !== title ||
      shown.children !== children ||
      shown.confirmLabel !== confirmLabel ||
      shown.confirmVariant !== confirmVariant)
  ) {
    setShown({ title, children, confirmLabel, confirmVariant });
  }

  return (
    <Modal show={show} onHide={onCancel} centered>
      <Modal.Header closeButton>
        <Modal.Title>{shown.title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>{shown.children}</Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant={shown.confirmVariant} onClick={onConfirm}>
          {shown.confirmLabel}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default ConfirmModal;
