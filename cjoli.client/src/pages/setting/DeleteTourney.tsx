import { Button, Input, Label, Modal } from "@heroui/react";
import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import ButtonLoading from "../../components/ButtonLoading";
import { useSetting } from "../../hooks/useSetting";
import BaseModal from "../../modals/BaseModal";

// everything is deleted with the tourney: its name has to be typed
const DeleteTourney = ({ onRemove }: { onRemove: () => Promise<unknown> }) => {
  const { tourney } = useSetting();
  const { t } = useTranslation();
  const [show, setShow] = useState(false);
  const [name, setName] = useState("");
  const title = t("setting.deleteTourney", "Delete the tourney");
  return (
    <>
      <Button
        variant="danger"
        className="self-start"
        data-testid="deleteTourney"
        onPress={() => {
          setName("");
          setShow(true);
        }}
      >
        {title}
      </Button>
      <BaseModal
        show={show}
        onClose={() => setShow(false)}
        title={title}
        isStatic
      >
        <Modal.Body className="flex flex-col gap-3 overflow-visible text-foreground">
          <p>
            {t(
              "setting.deleteTourneyHelp",
              "The whole tourney is deleted for good, with its matches and its scores.",
            )}
          </p>
          <Label htmlFor="deleteName">
            {t("setting.typeName", {
              name: tourney.name,
              defaultValue:
                "To confirm, type the name of the tourney: {{name}}",
            })}
          </Label>
          <Input
            id="deleteName"
            variant="secondary"
            className="text-base"
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="tertiary" onPress={() => setShow(false)}>
            <Trans i18nKey="button.cancel">Cancel</Trans>
          </Button>
          <ButtonLoading
            variant="danger"
            isDisabled={name.trim() != tourney.name.trim()}
            onClick={async () => {
              await onRemove();
            }}
          >
            {t("button.delete", "Delete")}
          </ButtonLoading>
        </Modal.Footer>
      </BaseModal>
    </>
  );
};

export default DeleteTourney;
