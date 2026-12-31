import type {
  Match,
  Ranking,
  Score,
  Tourney,
} from "../../cjoli.client/src/models";
import { t } from "./i18n.ts";
import { getTeamMatches } from "./matches.ts";
import {
  getResult,
  getStats,
  getTeamStats,
  isShootout,
  type GetTeam,
} from "./ranking.ts";

export type Period = "tourney" | "season" | "allTime";
export type TeamIds = [number, number];

export const getPeriodScore = (
  { scores }: Ranking,
  teamId: number,
  period: Period,
): Score | undefined =>
  ({
    tourney: scores.scoreTeams,
    season: scores.scoreTeamsSeason,
    allTime: scores.scoreTeamsAllTime,
  })[period]?.[teamId];

// all the teams together, in the same period
export const getPeriodAverage = (
  { scores }: Ranking,
  period: Period,
): Score | undefined =>
  ({
    tourney: scores.scoreTourney,
    season: scores.scoreSeason,
    allTime: scores.scoreAllTime,
  })[period];

const FEWER_IS_BETTER: (keyof Score)[] = ["loss", "goalAgainst", "penalty"];

// the statistics of two teams side by side, by match because one of them may
// have played more. best: the index of the team ahead; bars: their shares
export const getComparedStats = (
  ranking: Ranking,
  teamIds: TeamIds,
  period: Period,
) => {
  const { tourney } = ranking;
  const scores = teamIds.map((id) => getPeriodScore(ranking, id, period));
  if (!scores.some((score) => score?.game)) return [];
  const stats = scores.map((score) =>
    score?.game ? getTeamStats(tourney, score) : [],
  );
  const rows: { key: keyof Score; info: string }[] = [
    // only known in the tourney
    ...(period == "tourney"
      ? [{ key: "total" as const, info: t("points") }]
      : []),
    ...getStats(tourney).filter(
      ({ key }) => key != "penalty" || period == "tourney",
    ),
  ];
  return rows.map(({ key, info }) => {
    const [a, b] = scores.map((s) => (s?.game ? Number(s[key]) / s.game : NaN));
    const hasBest = key != "game" && key != "neutral" && (a > b || a < b);
    const isFirst = a > b != FEWER_IS_BETTER.includes(key);
    return {
      key,
      info,
      values: scores.map((score, i) => ({
        value: score?.game ? Number(score[key]) : "-",
        ratio: stats[i].find((s) => s.key == key)?.ratio ?? "",
      })),
      best: hasBest ? (isFirst ? 0 : 1) : undefined,
      // a difference can be negative
      bars:
        key != "game" && key != "goalDiff" && a + b > 0
          ? [a / (a + b), b / (a + b)]
          : undefined,
    };
  });
};

// the team ahead on the most statistics
export const getLeader = (rows: ReturnType<typeof getComparedStats>) => {
  const [a, b] = [0, 1].map((i) => rows.filter((r) => r.best == i).length);
  if (a + b == 0) return undefined;
  return {
    index: a == b ? undefined : a > b ? 0 : 1,
    count: Math.max(a, b),
    total: a + b,
  };
};

export interface TeamResult {
  match: Match;
  opponentId?: number;
  result: ReturnType<typeof getResult>;
  // its score first
  label: string;
}

// its score first
export const getScoreLabel = (match: Match, isA: boolean) => {
  if (match.forfeitA || match.forfeitB) return t("forfeit");
  const { scoreA, scoreB } = match;
  const score = isA ? `${scoreA} – ${scoreB}` : `${scoreB} – ${scoreA}`;
  return isShootout(match) ? `${score} ${t("shootoutShort")}` : score;
};

// the finished matches seen by a team, by time
const getTeamResults = (
  tourney: Tourney,
  teamId: number,
  getTeam: GetTeam,
): TeamResult[] =>
  getTeamMatches(tourney, teamId, getTeam)
    // the friendly matches do not count in the statistics either
    .filter((match) => match.done && !match.isEvent)
    .map((match) => {
      const isA = getTeam(match.positionIdA).id == teamId;
      return {
        match,
        opponentId: getTeam(isA ? match.positionIdB : match.positionIdA).id,
        result: getResult(match, isA),
        label: getScoreLabel(match, isA),
      };
    });

// their own matches, their last results and the opponents they both played
export const getComparedMatches = (
  tourney: Tourney,
  teamIds: TeamIds,
  getTeam: GetTeam,
) => {
  const results = teamIds.map((id) => getTeamResults(tourney, id, getTeam));
  const [a, b] = results;
  const opponentIds = [...new Set(a.map((r) => r.opponentId))].filter(
    (id) => id && b.some((r) => r.opponentId == id),
  );
  return {
    duels: a.filter((r) => r.opponentId == teamIds[1]),
    forms: results.map((r) => r.slice(-5)),
    opponents: opponentIds.map((id) => ({
      id: id!,
      results: results.map((r) => r.filter((m) => m.opponentId == id)),
    })),
  };
};
