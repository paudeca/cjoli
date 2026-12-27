import { Button } from "@heroui/react";
import { useState } from "react";
import CJoliTabs from "../../components/CJoliTabs";
import { useModal } from "../../hooks/useModal";
import { useSetting } from "../../hooks/useSetting";
import { Phase, Squad } from "../../models";
import MatchesSetting from "./MatchesSetting";
import PositionsSetting from "./PositionsSetting";
import {
  DeleteButton,
  FieldGrid,
  SettingInput,
  SettingSwitch,
} from "./SettingFields";

interface PhaseSquad {
  phase: Phase;
  squad: Squad;
}

const SquadsSetting = ({ indexPhase }: { indexPhase: number }) => {
  const { tourney } = useSetting();
  const { setShowWithData: showConfirmDelete } =
    useModal<PhaseSquad>("confirmDeleteSquad");
  const { setShowWithData: showAddPosition } =
    useModal<PhaseSquad>("addPosition");
  const { setShowWithData: showAddMatch } = useModal<PhaseSquad>("addMatch");
  const [squadId, setSquadId] = useState("");

  const phase = tourney.phases[indexPhase];
  const index = Math.max(
    phase.squads.findIndex((s) => `${s.id}` == squadId),
    0,
  );
  const squad = phase.squads[index];
  if (!squad) {
    return null;
  }
  const path = `phases.${indexPhase}.squads.${index}` as const;
  const props = { squad, phase, path };

  return (
    <div className="rounded-xl bg-surface-secondary p-2 md:p-3">
      <CJoliTabs
        tabs={phase.squads.map((s) => ({ id: `${s.id}`, label: s.name }))}
        active={`${squad.id}`}
        onSelect={setSquadId}
      />
      <div key={squad.id} className="flex flex-col gap-3">
        <FieldGrid>
          <SettingInput label="Name" name={`${path}.name`} />
          <SettingInput label="Order" name={`${path}.order`} type="number" />
          <SettingInput
            label="Bracket Size"
            name={`${path}.bracketSize`}
            type="number"
          />
          <SettingSwitch label="Bracket" name={`${path}.isBracket`} />
        </FieldGrid>
        <div className="flex flex-wrap gap-2">
          <Button onPress={() => showAddPosition(true, { phase, squad })}>
            Add Position
          </Button>
          <Button onPress={() => showAddMatch(true, { phase, squad })}>
            Add Match
          </Button>
          <DeleteButton
            label={`Remove ${squad.name}`}
            testId="deleteSquad"
            onPress={() => showConfirmDelete(true, { squad, phase })}
          />
        </div>
        <PositionsSetting {...props} />
        <MatchesSetting {...props} />
      </div>
    </div>
  );
};

export default SquadsSetting;
