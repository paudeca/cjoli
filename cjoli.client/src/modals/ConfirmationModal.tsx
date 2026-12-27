import { Button, Modal, Spinner } from "@heroui/react";
import { useModal } from "../hooks/useModal";
import { ReactNode, useState } from "react";
import { Trans } from "react-i18next";
import BaseModal from "./BaseModal";

interface ConfirmationModalProps<T> {
  id: string;
  title: string;
  children?: ReactNode;
  message?: (data: T) => ReactNode;
  onConfirm: (data: T) => Promise<boolean>;
}

const ConfirmationModal = <T,>({
  id,
  title,
  children,
  message,
  onConfirm,
}: ConfirmationModalProps<T>) => {
  const { show, setShow, data } = useModal<T>(id);
  const [running, setRunning] = useState(false);

  const confirm = async () => {
    setRunning(true);
    try {
      if (data && (await onConfirm(data))) {
        setShow(false);
      }
    } finally {
      setRunning(false);
    }
  };

  return (
    <BaseModal
      show={show}
      onClose={() => setShow(false)}
      title={title}
      isStatic
    >
      <Modal.Body>{message && data ? message(data) : children}</Modal.Body>
      <Modal.Footer>
        <Button variant="outline" onPress={() => setShow(false)}>
          <Trans i18nKey="button.no">No</Trans>
        </Button>
        <Button onPress={confirm} isPending={running}>
          {running && <Spinner size="sm" color="current" />}
          <Trans i18nKey="button.yes">Yes</Trans>
        </Button>
      </Modal.Footer>
    </BaseModal>
  );
};

export default ConfirmationModal;
