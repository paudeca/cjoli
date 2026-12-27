import { Button, Modal } from "@heroui/react";
import { ReactNode } from "react";
import { useModal } from "../hooks/useModal";
import { Trans } from "react-i18next";
import BaseModal from "../modals/BaseModal";

const InfoModal = ({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) => {
  const { show, setShow } = useModal(id);
  const close = () => setShow(false);

  return (
    <BaseModal show={show} onClose={close} title={title} isStatic>
      <Modal.Body className="text-danger">{children}</Modal.Body>
      <Modal.Footer>
        <Button variant="danger-soft" onPress={close}>
          <Trans i18nKey="button.close">Close</Trans>
        </Button>
      </Modal.Footer>
    </BaseModal>
  );
};

export default InfoModal;
