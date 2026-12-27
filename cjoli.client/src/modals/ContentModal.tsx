import { Modal } from "@heroui/react";
import { useModal } from "../hooks/useModal";
import { ReactNode } from "react";
import BaseModal from "./BaseModal";

interface ContentModalProps {
  id: string;
  title: string;
  children: ReactNode;
}
const ContentModal = ({ id, title, children }: ContentModalProps) => {
  const { show, setShow } = useModal(id);

  return (
    <BaseModal
      show={show}
      onClose={() => setShow(false)}
      title={title}
      size="lg"
    >
      <Modal.Body>{children}</Modal.Body>
    </BaseModal>
  );
};

export default ContentModal;
