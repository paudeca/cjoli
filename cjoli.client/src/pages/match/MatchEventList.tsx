import { PencilSquare, Trash } from "react-bootstrap-icons";
import { useTranslation } from "react-i18next";
import IconButton from "../../components/IconButton";
import { useCJoli } from "../../hooks/useCJoli";
import { Match, MatchEvent } from "../../models";
import { getTimeline } from "./matchSheet";
import { EVENT_ICONS, useEventLabel } from "./useEventLabel";
import { useRoster } from "./useRoster";

interface MatchEventListProps {
  match: Match;
  canEdit: boolean;
  onEdit: (event: MatchEvent) => void;
  onRemove: (event: MatchEvent) => void;
}

const MatchEventList = ({
  match,
  canEdit,
  onEdit,
  onRemove,
}: MatchEventListProps) => {
  const { findTeam, getTeamInfo } = useCJoli();
  const { t } = useTranslation();
  const eventLabel = useEventLabel(match);
  const getTeamRoster = useRoster();

  const teamName = (team: "A" | "B") =>
    getTeamInfo(team == "A" ? match.positionIdA : match.positionIdB).name;

  const playerName = (event: MatchEvent, number?: number) => {
    if (number === undefined || number === null) return undefined;
    const team = findTeam({
      positionId: event.team == "A" ? match.positionIdA : match.positionIdB,
    });
    const player = getTeamRoster(team).find((p) => p.number == number);
    return `#${number} ${player?.name ?? ""}`.trim();
  };

  const details = (event: MatchEvent) => {
    const assists = [event.assist1, event.assist2]
      .map((number) => playerName(event, number))
      .filter(Boolean)
      .join(", ");
    return [
      playerName(event, event.player),
      assists && `${t("matchSheet.assists", "Assists")} ${assists}`,
      event.text,
    ]
      .filter(Boolean)
      .join(" · ");
  };

  const buttons = (event: MatchEvent) =>
    canEdit && (
      <>
        {event.type != "Start" && (
          <IconButton
            label={t("button.edit", "Edit")}
            onClick={() => onEdit(event)}
          >
            <PencilSquare size={18} />
          </IconButton>
        )}
        <IconButton
          label={t("button.delete", "Delete")}
          className="text-red-600"
          onClick={() => onRemove(event)}
        >
          <Trash size={18} />
        </IconButton>
      </>
    );

  if (!match.matchEvents?.length) return null;
  return (
    <ol className="divide-y divide-separator">
      {getTimeline(match).map(({ event, score }) => {
        const { id, type, team, minute } = event;
        const content = (
          <>
            <div className="font-semibold">
              <span aria-hidden>{EVENT_ICONS[type]} </span>
              {eventLabel({ type })}
              {team && <span className="sr-only"> - {teamName(team)}</span>}
              {score && <span className="ml-2 whitespace-nowrap">{score}</span>}
            </div>
            <div className="text-sm text-gray-600">{details(event)}</div>
            {buttons(event)}
          </>
        );
        return (
          <li
            key={id}
            data-testid={`event-${id}`}
            className="grid grid-cols-[minmax(0,1fr)_3rem_minmax(0,1fr)] items-center gap-x-2 py-2 break-words"
          >
            {/* each team on its side, the minute in the middle */}
            <b className="col-start-2 row-start-1 text-center">
              {minute}&apos;
            </b>
            {team == "A" && (
              <div className="col-start-1 row-start-1 text-right">
                {content}
              </div>
            )}
            {team == "B" && (
              <div className="col-start-3 row-start-1">{content}</div>
            )}
            {!team && <div className="col-span-3 text-center">{content}</div>}
          </li>
        );
      })}
    </ol>
  );
};

export default MatchEventList;
