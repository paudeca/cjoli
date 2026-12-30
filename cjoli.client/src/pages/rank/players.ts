import { Ranking } from "../../models";

// the same rank for the same result, from a sorted list
export const addRanks = <T>(
  list: T[],
  isEqual: (a: T, b: T) => boolean,
): (T & { rank: number })[] =>
  list.map((item) => ({
    ...item,
    rank: list.findIndex((other) => isEqual(other, item)) + 1,
  }));

// without the robot (0), which has no place
export const getPlayers = (ranking?: Ranking) =>
  addRanks(
    ranking?.scores.bet.scores.filter((s) => s.userId) ?? [],
    (a, b) => a.score == b.score && a.perfect == b.perfect,
  );

export const formatRank = (rank: number) =>
  ["🥇", "🥈", "🥉"][rank - 1] ?? `${rank}`;
