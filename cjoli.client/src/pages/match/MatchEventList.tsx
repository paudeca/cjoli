import { PencilSquare, Trash } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import IconButton from "../../components/IconButton";
import { useCJoli } from "../../hooks/useCJoli";
import { Match, MatchEvent } from "../../models";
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
  const { findTeam } = useCJoli();
  const { t } = useTranslation();
  const eventLabel = useEventLabel(match);
  const getTeamRoster = useRoster();
  const events = match.matchEvents ?? [];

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

  if (events.length == 0) {
    return (
      <p className="py-4 text-center text-gray-600">
        <Trans i18nKey="matchSheet.empty">Nothing noted yet</Trans>
      </p>
    );
  }
  return (
    <ol className="divide-y divide-separator">
      {events.map((event) => (
        <li
          key={event.id}
          data-testid={`event-${event.id}`}
          className="flex items-center gap-2 py-2"
        >
          <b className="w-10 shrink-0 text-right">{event.minute}&apos;</b>
          <span aria-hidden>{EVENT_ICONS[event.type]}</span>
          <div className="min-w-0 flex-1 break-words">
            <div className="font-semibold">{eventLabel(event)}</div>
            <div className="text-sm text-gray-600">{details(event)}</div>
          </div>
          {canEdit && (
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
          )}
        </li>
      ))}
    </ol>
  );
};

export default MatchEventList;
