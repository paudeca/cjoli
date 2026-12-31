import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import TeamName from "../../components/TeamName";
import { EventPhase } from "../../models";
import EnterScoreButton from "../match/EnterScoreButton";
import { friendlyToMatch } from "./match/friendlyToMatch";
import PodiumRow from "./match/PodiumRow";

const EventsToDo = ({ events }: { events: EventPhase[] }) => {
  const { t } = useTranslation();
  if (events.length == 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">
        {t("toDo.events", "Friendly matches and contests")} ({events.length})
      </h3>
      {events.map((event) => (
        <div key={event.id} className="flex flex-col items-start gap-1">
          <span className="text-sm text-gray-600">
            {dayjs(event.time).format("dddd LT")} · {event.name}
          </span>
          {event.positionIds.map((positionId) => (
            <TeamName key={positionId} positionId={positionId} hideFavorite />
          ))}
          {event.eventType == "Friendly" ? (
            <EnterScoreButton match={friendlyToMatch(event, 0)} />
          ) : (
            <div className="w-full">
              <PodiumRow event={event} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default EventsToDo;
