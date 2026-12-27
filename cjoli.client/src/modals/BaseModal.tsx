import { Modal } from "@heroui/react";
import { ReactNode } from "react";

interface BaseModalProps {
  show: boolean;
  onClose: () => void;
  title: string;
  hideTitle?: boolean;
  size?: "md" | "lg";
  // closes only with its buttons
  isStatic?: boolean;
  children: ReactNode;
}

const BaseModal = ({
  show,
  onClose,
  title,
  hideTitle,
  size = "md",
  isStatic,
  children,
}: BaseModalProps) => (
  <Modal isOpen={!!show} onOpenChange={(open) => !open && onClose()}>
    <Modal.Backdrop
      isDismissable={!isStatic}
      isKeyboardDismissDisabled={isStatic}
    >
      <Modal.Container size={size} placement="center" scroll="outside">
        <Modal.Dialog aria-label={title} className="text-black">
          <Modal.CloseTrigger />
          {!hideTitle && (
            <Modal.Header>
              <Modal.Heading>{title}</Modal.Heading>
            </Modal.Header>
          )}
          {children}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  </Modal>
);

export default BaseModal;
