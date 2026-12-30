import { useTranslation } from "react-i18next";
import Collapsible from "../../components/Collapsible";
import { useModal } from "../../hooks/useModal";
import { useSetting } from "../../hooks/useSetting";
import { Phase, Position, Squad } from "../../models";
import PhaseSquadFields from "./PhaseSquadFields";
import {
  DeleteButton,
  FieldGrid,
  SettingInput,
  SettingSelect,
  SettingSwitch,
} from "./SettingFields";
import { useOptions } from "./useOptions";

interface PositionsSettingProps {
  squad: Squad;
  phase: Phase;
  path: `phases.${number}.squads.${number}`;
}

const PositionsSetting = ({ squad, phase, path }: PositionsSettingProps) => {
  const { tourney, getLabel } = useSetting();
  const { t } = useTranslation();
  const { matchTypes } = useOptions();
  const { setShowWithData: showConfirmDelete } = useModal<{
    position: Position;
    squad: Squad;
    phase: Phase;
  }>("confirmDeletePosition");

  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">{t("setting.positions", "Positions")}</h3>
      <p className="text-sm text-gray-600">
        {t(
          "setting.positionsHelp",
          "The places of the squad: a team, or the place in another phase which gives it",
        )}
      </p>
      {squad.positions.map((position, i) => {
        const name = `${path}.positions.${i}` as const;
        return (
          <Collapsible
            key={position.id}
            title={
              <>
                {position.value} - {getLabel(position, tourney)}
              </>
            }
          >
            <FieldGrid>
              <SettingSelect
                label={t("setting.team", "Team")}
                name={`${name}.teamId`}
                options={tourney.teams.map((t) => ({
                  label: t.name,
                  value: t.id,
                }))}
                emptyValue={0}
                isClearable
              />
              <SettingInput
                label={t("setting.name", "Name")}
                name={`${name}.name`}
              />
              <SettingInput
                label={t("setting.short", "Short name")}
                name={`${name}.short`}
              />
            </FieldGrid>
            <h4 className="font-semibold">
              {t("setting.parent", "Comes from the ranking of")}
            </h4>
            <PhaseSquadFields name={`${name}.parentPosition`} />
            <h4 className="font-semibold">
              {t("setting.fromMatch", "Or comes from a match of the bracket")}
            </h4>
            <FieldGrid>
              <SettingSelect
                label={t("setting.type", "Type")}
                name={`${name}.matchType`}
                options={matchTypes}
                isClearable
              />
              <SettingInput
                label={t("setting.matchOrder", "Number")}
                name={`${name}.matchOrder`}
                type="number"
              />
              <SettingSwitch
                label={t("setting.winner", "Winner of the match")}
                name={`${name}.winner`}
                help={t("setting.winnerHelp", "Off: the loser")}
              />
            </FieldGrid>
            <DeleteButton
              label={t("button.delete", "Delete")}
              testId="deletePosition"
              onPress={() =>
                showConfirmDelete(true, { position, squad, phase })
              }
            />
          </Collapsible>
        );
      })}
    </div>
  );
};

export default PositionsSetting;
