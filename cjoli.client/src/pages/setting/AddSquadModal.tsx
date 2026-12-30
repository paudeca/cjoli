import CJoliModal, { Field } from "../../components/CJoliModal";
import { useTranslation } from "react-i18next";
import { useModal } from "../../hooks/useModal";
import { Phase, Squad } from "../../models";

interface AddSquadModalProps {
  onAddSquad: (squad: Squad, phase: Phase) => Promise<boolean>;
}

const AddSquadModal = ({ onAddSquad }: AddSquadModalProps) => {
  const { t } = useTranslation();
  const { data: phase } = useModal<Phase>("addSquad");

  const fields: Field<{ value: string; isBracket: boolean }>[] = [
    {
      id: "value",
      label: t("setting.squadName", "Squad Name"),
      type: "text",
      autoFocus: true,
    },
    {
      id: "isBracket",
      label: t("setting.bracket", "Knockout bracket"),
      type: "switch",
    },
  ];

  const onSubmit = async ({
    value,
    isBracket,
  }: {
    value: string;
    isBracket: boolean;
  }) => {
    return (
      !!phase &&
      onAddSquad(
        {
          id: 0,
          name: value,
          positions: [],
          matches: [],
          order: 0,
          type: isBracket ? "Bracket" : "Ranking",
          isBracket,
          bracketSize: 0,
        },
        phase,
      )
    );
  };

  return (
    <CJoliModal
      id="addSquad"
      title={t("setting.addSquad", "Add a squad")}
      fields={fields}
      onSubmit={onSubmit}
    />
  );
};

export default AddSquadModal;
