import dayjs from "dayjs";
import { useWatch } from "react-hook-form";
import Select from "react-select";
import Collapsible from "../../components/Collapsible";
import { useModal } from "../../hooks/useModal";
import { useSetting } from "../../hooks/useSetting";
import { EventPhase, Phase, Position } from "../../models";
import {
  DeleteButton,
  FieldGrid,
  SettingHeader,
  SettingInput,
  SettingSelect,
} from "./SettingFields";

const TYPES = ["Info", "Resurfacing", "Lunch", "Friendly", "Competition"];

interface EventPositionsProps {
  phase: Phase;
  name: `phases.${number}.events.${number}.positionIds`;
}

const EventPositions = ({ phase, name }: EventPositionsProps) => {
  const { tourney, control, setValue } = useSetting();
  const positionIds = useWatch({ control, name }) ?? [];

  const getLabel = (position: Position) =>
    position.teamId > 0
      ? tourney.teams.find((t) => t.id == position.teamId)?.name
      : (position.name ?? position.value.toString());
  const options = phase.squads
    .flatMap((s) => s.positions)
    .map((p) => ({ label: getLabel(p) ?? p.id.toString(), value: p.id }));

  return (
    <div className="min-w-0">
      <div className="mb-1 font-medium">Positions</div>
      <Select
        isMulti
        aria-label="Positions"
        options={options}
        value={options.filter((o) => positionIds.includes(o.value))}
        onChange={(val) =>
          setValue(
            name,
            val.map((v) => v.value),
          )
        }
        menuPosition="fixed"
      />
    </div>
  );
};

const EventsSetting = ({ indexPhase }: { indexPhase: number }) => {
  const { tourney } = useSetting();
  const phase = tourney.phases[indexPhase];
  const { setShowWithData: showAddEvent } = useModal<Phase>("addEvent");
  const { setShowWithData: showConfirmDelete } = useModal<{
    event: EventPhase;
    phase: Phase;
  }>("confirmDeleteEvent");

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-surface-secondary p-2 md:p-3">
      <SettingHeader
        title="Events"
        add="Add Event"
        onAdd={() => showAddEvent(true, phase)}
      />
      {phase.events.map((e, i) => {
        const name = `phases.${indexPhase}.events.${i}` as const;
        return (
          <Collapsible
            key={e.id}
            title={
              <>
                <span className="block text-sm text-gray-500">
                  {dayjs(e.time).format("YYYY-MM-DD HH:mm")}
                </span>
                {e.name}
              </>
            }
          >
            <FieldGrid>
              <SettingSelect
                label="Type"
                name={`${name}.eventType`}
                options={TYPES.map((v) => ({ label: v, value: v }))}
              />
              <SettingInput label="Name" name={`${name}.name`} />
              <SettingInput
                label="Time"
                name={`${name}.time`}
                type="datetime-local"
              />
            </FieldGrid>
            <EventPositions phase={phase} name={`${name}.positionIds`} />
            <DeleteButton
              label="Remove event"
              testId="deleteEvent"
              onPress={() => showConfirmDelete(true, { event: e, phase })}
            />
          </Collapsible>
        );
      })}
    </div>
  );
};

export default EventsSetting;
