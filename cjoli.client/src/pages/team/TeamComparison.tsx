import dayjs from "dayjs";
import { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import TeamName from "../../components/TeamName";
import { useCJoli } from "../../hooks/useCJoli";
import { usePlace } from "../../hooks/usePlace";
import useUid from "../../hooks/useUid";
import { Score, Team } from "../../models";
import { useStats } from "../home/ranking/stats";
import {
  compareMatches,
  compareStat,
  getLeader,
  type TeamResult,
} from "./compare";
import ResultBadge from "./ResultBadge";
import { getRatio, StatKey } from "./statValues";

// not the colors of the clubs: two red ones could not be told apart
const COLORS = [
  { border: "border-[#f0997b]", bar: "bg-[#f0997b]" },
  { border: "border-[#85b7eb]", bar: "bg-[#85b7eb]" },
];

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section className="mb-5">
    <h3 className="mb-2 text-lg font-semibold">{title}</h3>
    {children}
  </section>
);

const Teams = ({ teams }: { teams: Team[] }) => (
  <div className="mb-2 grid grid-cols-2 gap-3">
    {teams.map((team, i) => (
      <div key={team.id} className={`border-b-4 pb-1 ${COLORS[i].border}`}>
        <TeamName team={team} hideFavorite className="font-semibold" />
      </div>
    ))}
  </div>
);

const useScoreLabel = () => {
  const { t } = useTranslation();
  return ({ match, score }: TeamResult) => {
    if (match.forfeitA || match.forfeitB) {
      return t("match.forfeit", "Forfeit");
    }
    const isShootout =
      match.scoreA == match.scoreB && (match.winnerA || match.winnerB);
    return isShootout ? `${score} ${t("compare.shootout", "SO")}` : score;
  };
};

const Scores = ({ results }: { results: TeamResult[] }) => {
  const getLabel = useScoreLabel();
  return (
    <div className="flex flex-col items-center gap-1">
      {results.map((r) => (
        <ResultBadge key={r.match.id} result={r.result} score={getLabel(r)} />
      ))}
    </div>
  );
};

interface TeamComparisonProps {
  team: Team;
  teamB: Team;
}

const Matches = ({
  team,
  teamB,
  children,
}: TeamComparisonProps & { children: ReactNode }) => {
  const { matches, findTeam, getSquad } = useCJoli();
  const { t } = useTranslation();
  const getLabel = useScoreLabel();
  const teams = [team, teamB];
  const { duels, forms, opponents } = compareMatches(
    matches,
    [team.id, teamB.id],
    findTeam,
  );
  return (
    <>
      {duels.length > 0 && (
        <Section title={t("compare.duels", "Head to head")}>
          <Teams teams={teams} />
          {duels.map((r) => (
            <div key={r.match.id} className="py-1 text-center">
              <b className="block text-2xl">{getLabel(r)}</b>
              <span className="text-sm text-gray-600">
                {[
                  dayjs(r.match.time).format("dddd LT"),
                  getSquad(r.match.squadId)?.name,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </div>
          ))}
        </Section>
      )}
      {forms.some((form) => form.length > 0) && (
        <Section title={t("compare.form", "Last 5 matches")}>
          {teams.map((team, i) => (
            <div
              key={team.id}
              className="flex min-h-12 items-center justify-between gap-2 border-b border-separator py-1"
            >
              <TeamName team={team} hideFavorite />
              <span className="flex gap-1">
                {forms[i].map(({ match, result }) => (
                  <ResultBadge key={match.id} result={result} />
                ))}
              </span>
            </div>
          ))}
        </Section>
      )}
      {children}
      {opponents.length > 0 && (
        <Section title={t("compare.opponents", "Common opponents")}>
          <Teams teams={teams} />
          {opponents.map(({ id, results }) => (
            <div
              key={id}
              data-testid={`opponent-${id}`}
              className="grid grid-cols-[1fr_1.4fr_1fr] items-center gap-1 border-b border-separator py-2"
            >
              <Scores results={results[0]} />
              <span className="flex justify-center">
                <TeamName teamId={id} hideFavorite className="text-sm" />
              </span>
              <Scores results={results[1]} />
            </div>
          ))}
        </Section>
      )}
    </>
  );
};

const Value = ({
  statKey,
  score,
  isBest,
}: {
  statKey: keyof Score;
  score?: Score;
  isBest: boolean;
}) => {
  const { t } = useTranslation();
  if (!score?.game) return <span className="text-center">-</span>;
  const hasRatio = statKey != "game" && statKey != "total";
  return (
    <span className="flex flex-col items-center">
      <b
        className={`rounded-lg px-2.5 text-lg ${isBest ? "bg-green-200" : ""}`}
      >
        {score[statKey] as number}
      </b>
      {hasRatio && (
        <span className="text-xs text-gray-600">
          {getRatio(statKey as StatKey, score, t("team.perMatch", "per match"))}
        </span>
      )}
    </span>
  );
};

const useScores = (teams: Team[]) => {
  const { modeScore, getScoreForTeam } = useCJoli();
  const uid = useUid();
  // all the seasons, out of a tourney
  const mode =
    uid || typeof modeScore == "object"
      ? modeScore
      : { seasons: [], categories: [] };
  return {
    scores: teams.map((team) => getScoreForTeam(mode, team)),
    isTourney: !!uid && modeScore == "tourney",
  };
};

const Stats = ({ team, teamB }: TeamComparisonProps) => {
  const { tourney, getTeamName, getTeamRank } = useCJoli();
  const { t } = useTranslation();
  const getPlaceName = usePlace();
  const teams = [team, teamB];
  const { scores, isTourney } = useScores(teams);
  const stats = useStats(tourney);
  const rows = [
    ...(isTourney
      ? [{ key: "total" as const, info: t("rank.total", "Points") }]
      : []),
    // only known in the tourney
    ...stats.filter(({ key }) => key != "penalty" || isTourney),
  ].map((stat) => ({ ...stat, ...compareStat(stat.key, scores) }));
  const leader = getLeader(rows);
  const places = teams.map((team) => isTourney && getTeamRank(team)?.order);

  if (!scores.some((score) => score?.game)) {
    return (
      <p className="py-4 text-center text-gray-600">
        {t("match.none", "No match")}
      </p>
    );
  }
  return (
    <Section title={t("team.tab.stats", "Statistics")}>
      <Teams teams={teams} />
      {leader && (
        <p
          className="py-1 text-center font-semibold text-balance"
          data-testid="leader"
        >
          {leader.index === undefined
            ? t("compare.even", "Level on the statistics")
            : t("compare.leader", {
                team: getTeamName(teams[leader.index]),
                count: leader.count,
                total: leader.total,
                defaultValue:
                  "{{team}} ahead on {{count}} of {{total}} statistics",
              })}
        </p>
      )}
      {places.some(Boolean) && (
        <div className="grid grid-cols-3 items-center border-b border-separator py-2 text-center">
          <b>{places[0] ? getPlaceName(places[0]) : "-"}</b>
          <span className="text-gray-600">{t("rank.ranking", "Ranking")}</span>
          <b>{places[1] ? getPlaceName(places[1]) : "-"}</b>
        </div>
      )}
      {rows.map(({ key, info, best, bars }) => (
        <div
          key={key}
          data-testid={`compare-${key}`}
          className="border-b border-separator py-2"
        >
          <div className="grid grid-cols-3 items-center">
            <Value statKey={key} score={scores[0]} isBest={best == 0} />
            <span className="text-center text-gray-600">{info}</span>
            <Value statKey={key} score={scores[1]} isBest={best == 1} />
          </div>
          {bars && (
            <div className="mt-1 flex h-2 gap-0.5" aria-hidden>
              {bars.map((bar, i) => (
                <span
                  key={i}
                  className={`rounded ${COLORS[i].bar}`}
                  style={{ flex: bar }}
                />
              ))}
            </div>
          )}
        </div>
      ))}
    </Section>
  );
};

// two teams side by side
const TeamComparison = (props: TeamComparisonProps) => {
  const { isTourney } = useScores([]);
  const stats = <Stats {...props} />;
  return (
    <div className="w-full min-w-0 text-base">
      {/* the seasons only have the totals */}
      {isTourney ? <Matches {...props}>{stats}</Matches> : stats}
    </div>
  );
};

export default TeamComparison;
