import { Match, Score, Team } from "../../models";
import { getWinner } from "../match/matchSheet";

const FEWER_IS_BETTER: (keyof Score)[] = ["loss", "goalAgainst", "penalty"];

// one statistic of two teams, by match because one of them may have played more.
// best: the index of the team ahead; bars: their shares
export const compareStat = (
  key: keyof Score,
  scores: (Score | undefined)[],
) => {
  const [a, b] = scores.map((s) => (s?.game ? Number(s[key]) / s.game : NaN));
  const hasBest = key != "game" && key != "neutral" && (a > b || a < b);
  const isFirst = a > b != FEWER_IS_BETTER.includes(key);
  return {
    best: hasBest ? (isFirst ? 0 : 1) : undefined,
    // a difference can be negative
    bars:
      key != "game" && key != "goalDiff" && a + b > 0
        ? [a / (a + b), b / (a + b)]
        : undefined,
  };
};

// the team ahead on the most statistics
export const getLeader = (rows: { best?: number }[]) => {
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
  result: "win" | "draw" | "loss";
  // its score first
  score: string;
}

type FindTeam = (args: { positionId?: number }) => Team | undefined;

// the finished matches seen by a team, by time
const getTeamResults = (
  matches: Match[],
  teamId: number,
  findTeam: FindTeam,
): TeamResult[] =>
  matches
    .filter((match) => match.done)
    .map((match) => ({
      match,
      ids: [match.positionIdA, match.positionIdB].map(
        (positionId) => findTeam({ positionId })?.id,
      ),
    }))
    .filter(({ ids }) => ids.includes(teamId))
    .sort((a, b) => String(a.match.time).localeCompare(String(b.match.time)))
    .map(({ match, ids }) => {
      const isA = ids[0] == teamId;
      const { scoreA, scoreB } = match;
      const winner = getWinner(match);
      return {
        match,
        opponentId: ids[isA ? 1 : 0],
        result: !winner ? "draw" : (winner == "A") == isA ? "win" : "loss",
        score: isA ? `${scoreA} – ${scoreB}` : `${scoreB} – ${scoreA}`,
      };
    });

// their own matches, their last results and the opponents they both played
export const compareMatches = (
  matches: Match[],
  teamIds: number[],
  findTeam: FindTeam,
) => {
  const results = teamIds.map((id) => getTeamResults(matches, id, findTeam));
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
