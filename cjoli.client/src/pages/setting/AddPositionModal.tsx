import CJoliModal, { Field } from "../../components/CJoliModal";
import { Phase, Position, Squad } from "../../models";
import { useTranslation } from "react-i18next";
import { useCJoli } from "../../hooks/useCJoli";
import { useState } from "react";
import { useModal } from "../../hooks/useModal";
import { useOptions } from "./useOptions";

interface AddPositionModalProps {
  onAddPosition: (
    position: Position,
    { phase, squad }: { phase: Phase; squad: Squad },
  ) => Promise<boolean>;
}

const AddPositionModal = ({ onAddPosition }: AddPositionModalProps) => {
  const { t } = useTranslation();
  const { matchTypes } = useOptions();
  const { tourney } = useCJoli();
  const { data } = useModal<{ phase: Phase; squad: Squad }>("addPosition");

  const [phaseParent, setPhaseParent] = useState<Phase>();
  const [squadParent, setSquadParent] = useState<Squad>();

  const optionPositions = squadParent
    ? squadParent.positions.map((p) => ({
        label: p.value.toString(),
        value: p.value,
      }))
    : (phaseParent?.squads ?? [])
        .reduce<Position[]>((acc, s) => [...acc, ...s.positions], [])
        .map((_p, i) => ({ label: (i + 1).toString(), value: i + 1 }));

  const fields: Field<Position>[] = [
    {
      id: "value",
      label: t("setting.place", "Place"),
      type: "number",
    },
    {
      id: "name",
      label: t("setting.name", "Name"),
      type: "text",
      autoFocus: true,
      testId: "positionName",
    },
    {
      id: "short",
      label: t("setting.short", "Short name"),
      type: "text",
    },
    {
      id: "teamId",
      label: t("setting.team", "Team"),
      type: "select",
      options: tourney?.teams.map((t) => ({ label: t.name, value: t.id })),
      testId: "teamPosition",
    },
    {
      id: "parentPosition.phaseId",
      label: t("setting.parentPhase", "Comes from the phase"),
      type: "select",
      options: tourney?.phases
        .filter((p) => p.id != data?.phase.id)
        .map((p) => ({ label: p.name, value: p.id })),
      onChange: (value?: string) =>
        setPhaseParent(tourney?.phases.find((p) => p.id.toString() == value)),
    },
    {
      id: "parentPosition.squadId",
      label: t("setting.squad", "Squad"),
      type: "select",
      options: phaseParent?.squads.map((s) => ({ label: s.name, value: s.id })),
      onChange: (value?: string) =>
        setSquadParent(
          phaseParent?.squads.find((s) => s.id.toString() == value),
        ),
    },
    {
      id: "parentPosition.value",
      label: t("setting.parentPlace", "Place in this phase"),
      type: "select",
      options: optionPositions,
    },
    {
      id: "matchType",
      label: t("setting.fromMatch", "Or comes from a match of the bracket"),
      type: "select",
      options: matchTypes,
    },
    {
      id: "winner",
      label: t("setting.winner", "Winner of the match"),
      type: "switch",
    },
  ];

  const onSubmit = async (position: Position) => {
    return !!data && onAddPosition(position, data);
  };

  return (
    <CJoliModal
      id="addPosition"
      title={`${t("setting.addPosition", "Add a position")} · ${data?.squad.name}`}
      fields={fields}
      onSubmit={onSubmit}
      values={{ value: data ? data.squad.positions.length + 1 : 1 }}
    />
  );
};

export default AddPositionModal;
