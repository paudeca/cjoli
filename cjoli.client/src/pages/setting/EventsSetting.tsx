import dayjs from "dayjs";
import { useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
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
import { useOptions } from "./useOptions";

interface EventPositionsProps {
  phase: Phase;
  name: `phases.${number}.events.${number}.positionIds`;
}

const EventPositions = ({ phase, name }: EventPositionsProps) => {
  const { tourney, control, setValue } = useSetting();
  const { t } = useTranslation();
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
      <div className="mb-1 font-medium">{t("setting.teams", "Teams")}</div>
      <Select
        isMulti
        aria-label={t("setting.teams", "Teams")}
        placeholder=""
        options={options}
        value={options.filter((o) => positionIds.includes(o.value))}
        onChange={(val) =>
          setValue(
            name,
            val.map((v) => v.value),
            { shouldDirty: true },
          )
        }
        menuPosition="fixed"
      />
    </div>
  );
};

const EventsSetting = ({ indexPhase }: { indexPhase: number }) => {
  const { tourney } = useSetting();
  const { t } = useTranslation();
  const { eventTypes } = useOptions();
  const phase = tourney.phases[indexPhase];
  const { setShowWithData: showAddEvent } = useModal<Phase>("addEvent");
  const { setShowWithData: showConfirmDelete } = useModal<{
    event: EventPhase;
    phase: Phase;
  }>("confirmDeleteEvent");

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-surface-secondary p-2 md:p-3">
      <SettingHeader
        title={t("setting.events", "Events")}
        add={t("setting.addEvent", "Add an event")}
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
                  {dayjs(e.time).format("dddd LL LT")}
                </span>
                {e.name}
              </>
            }
          >
            <FieldGrid>
              <SettingSelect
                label={t("setting.type", "Type")}
                name={`${name}.eventType`}
                options={eventTypes}
              />
              <SettingInput
                label={t("setting.name", "Name")}
                name={`${name}.name`}
              />
              <SettingInput
                label={t("setting.time", "Date and time")}
                name={`${name}.time`}
                type="datetime-local"
              />
            </FieldGrid>
            <EventPositions phase={phase} name={`${name}.positionIds`} />
            <DeleteButton
              label={t("button.delete", "Delete")}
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
