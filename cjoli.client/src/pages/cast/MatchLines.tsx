import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { useCJoli } from "../../hooks/useCJoli";
import { Match } from "../../models";
import { getWinner, isLiveMatch, toLiveScore } from "../match/matchSheet";
import CastTeam from "./CastTeam";
import { LARGE } from "./slides";

const MatchLine = ({ match }: { match: Match }) => {
  const { getSquad } = useCJoli();
  const { t } = useTranslation();
  const isLive = isLiveMatch(match);
  const score = isLive ? toLiveScore(match) : match;
  const winner = match.done ? getWinner(match) : undefined;
  const time = dayjs(match.time);
  const details = [
    match.isEvent
      ? t("event.friendly", "🤝 Friendly match")
      : getSquad(match.squadId)?.name,
    match.location,
  ].filter(Boolean);
  const getTeam = (side: "A" | "B") => (
    <CastTeam
      positionId={side == "A" ? match.positionIdA : match.positionIdB}
      isReversed={side == "A"}
      className={winner == side ? "font-bold" : ""}
    />
  );
  return (
    <div className="grid max-md:grid-cols-[4.5em_minmax(0,1fr)_3em_minmax(0,1fr)] grid-cols-[8em_minmax(0,1fr)_4em_minmax(0,1fr)] items-center gap-[0.4em] border-t border-separator py-[0.35em] first:border-0">
      <span className="min-w-0 leading-tight">
        <b>{time.format(time.isSame(dayjs(), "day") ? "LT" : "ddd LT")}</b>
        <span className="block truncate text-[0.65em] text-gray-600">
          {details.join(" · ")}
        </span>
      </span>
      {getTeam("A")}
      {/* never "0 - 0" before the first line of the sheet */}
      <b
        className={`text-center whitespace-nowrap ${isLive ? "text-red-700" : ""}`}
      >
        {score.done ? `${score.scoreA} – ${score.scoreB}` : "–"}
        {(match.forfeitA || match.forfeitB) && (
          <span className="block text-[0.6em]">
            {t("match.forfeit", "Forfeit")}
          </span>
        )}
      </b>
      {getTeam("B")}
    </div>
  );
};

const MatchLines = ({
  matches,
  className = matches.length > 3 ? "" : LARGE,
}: {
  matches: Match[];
  className?: string;
}) => (
  <div className={className}>
    {matches.map((match) => (
      <MatchLine key={`${match.isEvent}-${match.id}`} match={match} />
    ))}
  </div>
);

export default MatchLines;
