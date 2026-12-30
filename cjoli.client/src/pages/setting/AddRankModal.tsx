import CJoliModal, { Field } from "../../components/CJoliModal";
import { Phase, Rank, Squad } from "../../models";
import { useTranslation } from "react-i18next";
import { useCJoli } from "../../hooks/useCJoli";
import React from "react";

interface AddRankModalProps {
  onAddRank: (rank: Rank) => Promise<boolean>;
}

const AddRankModal = ({ onAddRank }: AddRankModalProps) => {
  const { t } = useTranslation();
  const { tourney } = useCJoli();

  const [phase, setPhase] = React.useState<Phase | undefined>(
    //tourney?.phases.length == 1 ? tourney?.phases[0] : undefined
    undefined,
  );
  const [squad, setSquad] = React.useState<Squad | undefined>(
    //phase?.squads.length == 1 ? phase?.squads[0] : undefined
    undefined,
  );

  const fields: Field<Rank>[] = [
    {
      id: "phaseId",
      label: t("setting.phase", "Phase"),
      type: "select",
      required: true,
      options: tourney?.phases.map((p) => ({ label: p.name, value: p.id })),
      onChange: (value?: string) => {
        setPhase(tourney?.phases.find((p) => p.id.toString() == value));
      },
    },
    {
      id: "squadId",
      label: t("setting.squad", "Squad"),
      type: "select",
      required: true,
      options: phase?.squads.map((s) => ({ label: s.name, value: s.id })),
      onChange: (value?: string) =>
        setSquad(phase?.squads.find((s) => s.id.toString() == value)),
    },
    {
      id: "value",
      label: t("setting.place", "Place"),
      type: "select",
      required: true,
      options: [
        ...Array(
          squad?.isBracket ? squad?.bracketSize : squad?.positions.length,
        ).keys(),
      ].map((i) => ({
        label: (i + 1).toString(),
        value: i + 1,
      })),
    },
  ];

  const values = {
    phaseId: undefined, //tourney?.phases.length == 1 ? tourney?.phases[0].id : undefined,
    squadId: undefined, //phase?.squads.length == 1 ? phase?.squads[0].id : undefined,
  };

  return (
    <CJoliModal
      id="addRank"
      values={values}
      title={t("setting.addRank", "Add a rank")}
      fields={fields}
      onSubmit={onAddRank}
    />
  );
};

export default AddRankModal;
