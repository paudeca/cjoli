import dayjs from "dayjs";
import { ChevronRight } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import SimulationIcon from "../../components/SimulationIcon";
import TeamName from "../../components/TeamName";
import { useCJoli } from "../../hooks/useCJoli";
import { usePath } from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import { IMatch, Match, Team } from "../../models";
import LiveChip from "../home/match/LiveChip";
import { getWinner, isLiveMatch, toLiveScore } from "../match/matchSheet";

const RESULTS = {
  win: { label: "V", className: "bg-win text-white" },
  draw: { label: "N", className: "bg-draw text-black" },
  loss: { label: "D", className: "bg-loss text-white" },
};

const ResultBadge = ({
  result,
  isSimulation,
}: {
  result: keyof typeof RESULTS;
  isSimulation: boolean;
}) => {
  const { t } = useTranslation();
  const names = {
    win: t("rank.win", "Victories"),
    draw: t("rank.neutral", "Drawn games"),
    loss: t("rank.loss", "Defeats"),
  };
  const { label, className } = RESULTS[result];
  return (
    <span
      role="img"
      aria-label={names[result]}
      className={`flex size-8 shrink-0 items-center justify-center rounded-lg font-bold ${className} ${isSimulation ? "opacity-60" : ""}`}
    >
      {label}
    </span>
  );
};

const getRealScore = (match: Match): IMatch | undefined => {
  if (isLiveMatch(match)) return toLiveScore(match);
  return match.done ? match : undefined;
};

// a match seen by the team: its score is always on the left
const TeamMatch = ({ match, isA }: { match: Match; isA: boolean }) => {
  const { getSquad } = useCJoli();
  const { canScore } = useUser();
  const { t } = useTranslation();
  const path = usePath();
  const isLive = isLiveMatch(match);
  const isSimulation = !match.done && !isLive && !!match.userMatch && !canScore;
  const score = isSimulation ? match.userMatch : getRealScore(match);
  const winner = score && getWinner(score);
  const isForfeit = score?.forfeitA || score?.forfeitB;
  const time = dayjs(match.time).format("LT");
  const details = [
    score && time,
    getSquad(match.squadId)?.name,
    match.location,
    isForfeit && t("match.forfeit", "Forfeit"),
    winner &&
      !isForfeit &&
      score.scoreA == score.scoreB &&
      t("match.afterShootout", "in the shootout"),
  ];
  return (
    <Link
      to={`${path}match/${match.id}`}
      data-testid={`teamMatch-${match.id}`}
      className="flex min-h-14 items-center gap-3 py-2 hover:bg-black/5"
    >
      {score && !isLive ? (
        <ResultBadge
          result={!winner ? "draw" : (winner == "A") == isA ? "win" : "loss"}
          isSimulation={isSimulation}
        />
      ) : (
        <span className="w-8 shrink-0" />
      )}
      <span className="min-w-0 flex-1">
        <TeamName
          positionId={isA ? match.positionIdB : match.positionIdA}
          hideFavorite
        />
        <span className="block text-sm text-gray-600">
          {details.filter(Boolean).join(" · ")}
        </span>
      </span>
      {isLive && <LiveChip />}
      <SimulationIcon show={isSimulation} />
      <b className="shrink-0 text-lg whitespace-nowrap">
        {score
          ? isA
            ? `${score.scoreA} – ${score.scoreB}`
            : `${score.scoreB} – ${score.scoreA}`
          : time}
      </b>
      <ChevronRight className="shrink-0 text-gray-500" aria-hidden />
    </Link>
  );
};

const TeamMatches = ({ team }: { team: Team }) => {
  const { matches, findTeam, isTeamInMatch } = useCJoli();
  const path = usePath();
  const days = new Map<string, Match[]>();
  matches
    .filter((match) => isTeamInMatch(team.id, match))
    .sort((a, b) => String(a.time).localeCompare(String(b.time)))
    .forEach((match) => {
      const day = dayjs(match.time).format("YYYY-MM-DD");
      days.set(day, [...(days.get(day) ?? []), match]);
    });
  return (
    <>
      {days.size == 0 && (
        <p className="py-4 text-center text-gray-600">
          <Trans i18nKey="match.none">No match</Trans>
        </p>
      )}
      {[...days].map(([day, dayMatches]) => (
        <section key={day} className="mb-4">
          <h3 className="font-semibold first-letter:uppercase">
            {dayjs(day).format("dddd LL")}
          </h3>
          <div className="divide-y divide-separator">
            {dayMatches.map((match) => (
              <TeamMatch
                key={match.id}
                match={match}
                isA={findTeam({ positionId: match.positionIdA })?.id == team.id}
              />
            ))}
          </div>
        </section>
      ))}
      <Link to={path} className="font-semibold text-team-title underline">
        <Trans i18nKey="team.seeRanking">See the ranking</Trans>
      </Link>
    </>
  );
};

export default TeamMatches;
