import Collapsible from "../../components/Collapsible";
import { useModal } from "../../hooks/useModal";
import { useSetting } from "../../hooks/useSetting";
import { Phase, Position, Squad } from "../../models";
import { MATCH_TYPES } from "../../models/Match";
import PhaseSquadFields from "./PhaseSquadFields";
import {
  DeleteButton,
  FieldGrid,
  SettingInput,
  SettingSelect,
  SettingSwitch,
} from "./SettingFields";

interface PositionsSettingProps {
  squad: Squad;
  phase: Phase;
  path: `phases.${number}.squads.${number}`;
}

const PositionsSetting = ({ squad, phase, path }: PositionsSettingProps) => {
  const { tourney, getLabel } = useSetting();
  const { setShowWithData: showConfirmDelete } = useModal<{
    position: Position;
    squad: Squad;
    phase: Phase;
  }>("confirmDeletePosition");

  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">Positions</h3>
      {squad.positions.map((position, i) => {
        const name = `${path}.positions.${i}` as const;
        return (
          <Collapsible
            key={position.id}
            title={
              <>
                {position.value} - {getLabel(position, tourney)}{" "}
                <span className="text-sm text-gray-500">
                  (id:{position.id})
                </span>
              </>
            }
          >
            <FieldGrid>
              <SettingSelect
                label="Team"
                name={`${name}.teamId`}
                options={tourney.teams.map((t) => ({
                  label: t.name,
                  value: t.id,
                }))}
                emptyValue={0}
                isClearable
              />
              <SettingInput label="Name" name={`${name}.name`} />
              <SettingInput label="Short" name={`${name}.short`} />
            </FieldGrid>
            <h4 className="font-semibold">Parent position</h4>
            <PhaseSquadFields name={`${name}.parentPosition`} />
            <h4 className="font-semibold">Match</h4>
            <FieldGrid>
              <SettingSelect
                label="Match type"
                name={`${name}.matchType`}
                options={MATCH_TYPES.map((v) => ({ label: v, value: v }))}
                isClearable
              />
              <SettingInput
                label="Match order"
                name={`${name}.matchOrder`}
                type="number"
              />
              <SettingSwitch label="Winner" name={`${name}.winner`} />
            </FieldGrid>
            <DeleteButton
              label="Remove position"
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
