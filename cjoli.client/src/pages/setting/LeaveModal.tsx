import { Button, Modal } from "@heroui/react";
import { useEffect } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useBlocker } from "react-router-dom";
import BaseModal from "../../modals/BaseModal";

// warns before leaving the page with changes not saved
const LeaveModal = ({ hasChanges }: { hasChanges: boolean }) => {
  const { t } = useTranslation();
  const { state, reset, proceed } = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasChanges && currentLocation.pathname != nextLocation.pathname,
  );
  useEffect(() => {
    if (!hasChanges) return;
    // the browser shows its own message
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasChanges]);

  return (
    <BaseModal
      show={state == "blocked"}
      onClose={() => reset?.()}
      title={t("setting.unsaved", "Changes not saved")}
      isStatic
    >
      <Modal.Body>
        <Trans i18nKey="setting.leave">
          You will lose your changes if you leave this page.
        </Trans>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="danger" onPress={() => proceed?.()}>
          <Trans i18nKey="setting.leaveButton">Leave without saving</Trans>
        </Button>
        <Button onPress={() => reset?.()}>
          <Trans i18nKey="setting.stay">Stay</Trans>
        </Button>
      </Modal.Footer>
    </BaseModal>
  );
};

export default LeaveModal;
