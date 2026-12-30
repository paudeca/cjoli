import CJoliModal, { Field } from "../../components/CJoliModal";
import { useTranslation } from "react-i18next";
import { useModal } from "../../hooks/useModal";
import { useOptions } from "./useOptions";
import { EventPhase, Phase } from "../../models";
import dayjs from "dayjs";

interface AddEventModalProps {
  onAddEvent: (event: EventPhase, phase: Phase) => Promise<boolean>;
}

const AddEventModal = ({ onAddEvent }: AddEventModalProps) => {
  const { t } = useTranslation();
  const { eventTypes } = useOptions();
  const { data: phase } = useModal<Phase>("addEvent");

  const fields: Field<EventPhase>[] = [
    {
      id: "eventType",
      label: t("setting.type", "Type"),
      type: "select",
      options: eventTypes,
    },
    {
      id: "name",
      label: t("setting.name", "Name"),
      type: "text",
    },
    {
      id: "time",
      label: t("setting.time", "Date and time"),
      type: "datetime-local",
    },
  ];

  const onSubmit = async (event: EventPhase) =>
    !!phase && onAddEvent(event, phase);

  const nextTime = phase?.events[phase?.events.length - 1]?.time;

  return (
    <CJoliModal
      id="addEvent"
      title={t("setting.addEvent", "Add an event")}
      fields={fields}
      onSubmit={onSubmit}
      values={{ time: dayjs(nextTime).format("YYYY-MM-DDTHH:mm:ss") }}
    />
  );
};

export default AddEventModal;
