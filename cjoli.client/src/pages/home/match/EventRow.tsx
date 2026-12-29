import dayjs from "dayjs";
import { EventPhase } from "../../../models";
import TeamName from "../../../components/TeamName";
import useScreenSize from "../../../hooks/useScreenSize";
import { useTranslation } from "react-i18next";
import TeamSelect from "../../../components/TeamSelect";
import { useCJoli } from "../../../hooks/useCJoli";
import ScoreButton from "./ScoreButton";
import { useState } from "react";
import { useMatch } from "../../../hooks/useMatch";
import useUid from "../../../hooks/useUid";
import { useUser } from "../../../hooks/useUser";

interface EventRowProps {
  event: EventPhase;
  hasLocation: boolean;
  modeCast?: boolean;
  index: number;
  rowSpan: number;
}
// eslint-disable-next-line complexity
const EventRow = ({
  event,
  hasLocation,
  modeCast,
  index,
  rowSpan,
}: EventRowProps) => {
  const { teams, findTeam } = useCJoli();
  const { t } = useTranslation();
  const uid = useUid();
  const { updateEvent } = useMatch(uid);
  const { isAdmin, isTable, userConfig } = useUser();

  const isMine =
    !modeCast &&
    event.positionIds.some((positionId) => {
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
  const canEdit = (isAdmin || isTable) && !modeCast;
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

  const datas: {
    first?: number;
    second?: number;
    third?: number;
    done: boolean;
  } = event.datas ? JSON.parse(event.datas) : { done: false };

  const [selected, setSelected] = useState(datas);

  const editMode = canEdit && !datas.done;

  const podium = [
    { key: "first", icon: "🥇" },
    { key: "second", icon: "🥈" },
    { key: "third", icon: "🥉" },
  ] as const;

  const competition = event.eventType == "Competition" && (
    <div className="mt-2 flex flex-col gap-2 md:flex-row md:items-center">
      {podium.map(({ key, icon }) => (
        <div key={key} className="flex min-w-0 flex-1 items-center gap-2">
          <span>{icon}</span>
          {editMode ? (
            <div className="min-w-0 flex-1 text-left">
              <TeamSelect
                value={selected[key]}
                teams={teams ?? []}
                onChangeTeam={(team) =>
                  setSelected({ ...selected, [key]: team?.id })
                }
                isClearable
              />
            </div>
          ) : (
            <TeamName teamId={datas[key]} hideFavorite />
          )}
        </div>
      ))}
      {canEdit && (
        <ScoreButton
          action={datas.done ? "remove" : "save"}
          id={`event-${event.id}`}
          onClick={() =>
            updateEvent(
              event,
              datas.done
                ? { first: 0, second: 0, third: 0, done: false }
                : { ...selected, done: true },
            )
          }
        />
      )}
    </div>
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

  const thin = competition || modeCast ? "" : "py-0.5! text-sm";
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
