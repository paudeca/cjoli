import dayjs from "dayjs";
import { Score } from "../../models";

export type StatKey =
  | "game"
  | "win"
  | "neutral"
  | "loss"
  | "goalFor"
  | "goalAgainst"
  | "goalDiff"
  | "shutOut"
  | "penalty";

// a share of the matches, else a number by match
export const getRatio = (key: StatKey, score: Score, perMatch: string) =>
  ["win", "neutral", "loss", "shutOut"].includes(key)
    ? `${Math.round((score[key] / score.game) * 100)} %`
    : `${(score[key] / score.game).toLocaleString(dayjs.locale(), { maximumFractionDigits: 1 })} ${perMatch}`;

// zero is only a result when fewer is better
export const hasRank = (key: StatKey, score: Score) =>
  score.ranks?.[key] !== undefined &&
  (score[key] != 0 || ["loss", "goalAgainst", "goalDiff"].includes(key));
