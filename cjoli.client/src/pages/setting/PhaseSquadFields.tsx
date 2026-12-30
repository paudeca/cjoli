import { useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useSetting } from "../../hooks/useSetting";
import { ParentPosition, Rank } from "../../models";
import { FieldGrid, SelectField } from "./SettingFields";

interface PhaseSquadFieldsProps {
  name:
    | `ranks.${number}`
    | `phases.${number}.squads.${number}.positions.${number}.parentPosition`;
  // the server refuses a rank without squad
  isRequired?: boolean;
}

const PhaseSquadFields = ({ name, isRequired }: PhaseSquadFieldsProps) => {
  const { tourney, control, setValue } = useSetting();
  const { t } = useTranslation();
  const setParent = (value: unknown) =>
    setValue(name, value as never, { shouldDirty: true });
  const current = useWatch({ control, name }) as
    | Rank
    | ParentPosition
    | undefined;

  const getSquads = (phaseId?: number) =>
    tourney.phases.find((p) => p.id == phaseId)?.squads ?? [];
  const getValues = (phaseId?: number, squadId?: number) => {
    const squads = getSquads(phaseId);
    const squad = squads.find((s) => s.id == squadId);
    return squad
      ? squad.positions.map((p) => p.value)
      : squads.flatMap((s) => s.positions).map((_p, i) => i + 1);
  };

  const change = (phaseId: number, squadId: number) => {
    const values = getValues(phaseId, squadId);
    // the server can't build the ranking with a position 0
    const value = current && values.includes(current.value) ? current.value : 1;
    setParent({ ...current, phaseId, squadId, value });
  };

  return (
    <FieldGrid>
      <SelectField
        label={t("setting.phase", "Phase")}
        options={tourney.phases.map((p) => ({ label: p.name, value: p.id }))}
        value={current?.phaseId}
        onChange={(phaseId) =>
          phaseId ? change(phaseId as number, 0) : setParent(undefined)
        }
        isClearable={!isRequired}
      />
      <SelectField
        label={t("setting.squad", "Squad")}
        options={getSquads(current?.phaseId).map((s) => ({
          label: s.name,
          value: s.id,
        }))}
        value={current?.squadId}
        onChange={(squadId) =>
          change(current!.phaseId, (squadId as number) ?? 0)
        }
        isClearable={!isRequired}
      />
      <SelectField
        label={t("setting.place", "Place")}
        options={getValues(current?.phaseId, current?.squadId).map((v) => ({
          label: `${v}`,
          value: v,
        }))}
        value={current?.value}
        onChange={(value) => setParent({ ...current, value })}
      />
    </FieldGrid>
  );
};

export default PhaseSquadFields;
