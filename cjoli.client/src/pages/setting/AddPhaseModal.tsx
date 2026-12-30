import CJoliModal, { Field } from "../../components/CJoliModal";
import { useTranslation } from "react-i18next";
import { Phase } from "../../models";

interface AddPhaseModalProps {
  onAddPhase: (phase: Phase) => Promise<boolean>;
}

const AddPhaseModal = ({ onAddPhase }: AddPhaseModalProps) => {
  const { t } = useTranslation();

  const fields: Field<{ value: string }>[] = [
    {
      id: "value",
      label: t("setting.phaseName", "Phase Name"),
      type: "text",
      autoFocus: true,
    },
  ];

  const onSubmit = ({ value }: { value: string }) =>
    onAddPhase({ id: 0, name: value, squads: [], events: [] });

  return (
    <CJoliModal
      id="addPhase"
      title={t("setting.addPhase", "Add a phase")}
      fields={fields}
      onSubmit={onSubmit}
    />
  );
};

export default AddPhaseModal;
