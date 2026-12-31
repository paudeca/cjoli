import dayjs from "dayjs";
import { EventPhase } from "../../../models";
import TeamName from "../../../components/TeamName";
import useScreenSize from "../../../hooks/useScreenSize";
import { useTranslation } from "react-i18next";
import { useCJoli } from "../../../hooks/useCJoli";
import PodiumRow from "./PodiumRow";
import { useUser } from "../../../hooks/useUser";

interface EventRowProps {
  event: EventPhase;
  hasLocation: boolean;
  index: number;
  rowSpan: number;
}
// eslint-disable-next-line complexity
const EventRow = ({ event, hasLocation, index, rowSpan }: EventRowProps) => {
  const { findTeam } = useCJoli();
  const { t } = useTranslation();
  const { userConfig } = useUser();

  const isMine = event.positionIds.some((positionId) => {
    const teamId = findTeam({ positionId })?.id;
    return !!teamId && teamId == userConfig.favoriteTeamId;
  });

  const extra = event.positionIds.map((positionId) => (
    <TeamName
      key={positionId}
      positionId={positionId}
      hideFavorite
      className={isMine ? "font-semibold text-team-title" : ""}
    />
  ));
  const { isMobile } = useScreenSize();
  const time = dayjs(event.time).format("LT");

  const label =
    event.eventType == "Resurfacing"
      ? t("event.resurfacing", "🚛 Resurfacing")
      : event.name;
  const content =
    extra.length != 0 ? (
      <>
        {label} - {extra}
      </>
    ) : (
      label
    );

  const competition = event.eventType == "Competition" && (
    <PodiumRow event={event} />
  );

  // a thin line between the matches
  if (isMobile && !competition) {
    return (
      <div
        className={`flex flex-wrap items-center gap-x-2 rounded-lg px-2 text-sm ${isMine ? "bg-amber-100 py-1.5" : "text-gray-600"}`}
      >
        <b>{time}</b> {label} {extra}
      </div>
    );
  }
  if (isMobile) {
    return (
      <div className="rounded-xl border border-border bg-surface-secondary p-3">
        <b>{time}</b> · {label}
        {event.positionIds.map((positionId) => (
          <div key={positionId}>
            <TeamName positionId={positionId} hideFavorite />
          </div>
        ))}
        {competition}
      </div>
    );
  }

  const thin = competition ? "" : "py-0.5! text-sm";
  return (
    <tr>
      {index == 0 && (
        <td rowSpan={rowSpan} className={`bg-white font-semibold ${thin}`}>
          {time}
        </td>
      )}
      <td
        colSpan={hasLocation ? 5 : 4}
        className={`${thin} ${isMine ? "bg-amber-100" : ""}`}
      >
        <div>{content}</div>
        {competition}
      </td>
    </tr>
  );
};

export default EventRow;
