import type { Match, MatchEvent, User } from "../../cjoli.client/src/models";

export type Side = "A" | "B";
export const SIDES: Side[] = ["A", "B"];

// same rules as useUser on the web
export const getRights = (user: User | undefined, tourneyId: number) => {
  const config = user?.configs?.find((c) => c.tourneyId == tourneyId);
  const isAdmin = user?.role == "ADMIN" || !!config?.isAdmin;
  return {
    isAdmin,
    // in simulation the server saves a forecast, not the real score
    canScore: isAdmin && !config?.useCustomEstimate,
    config,
  };
};

export const getAdminIds = (user: User) =>
  user.configs?.filter((c) => c.isAdmin).map((c) => c.tourneyId) ?? [];

export const isAnyAdmin = (user?: User) =>
  user?.role == "ADMIN" || !!user?.configs?.some((c) => c.isAdmin);

export interface ScoreEntry {
  scores: Record<Side, number>;
  forfeit?: Side;
  // of the shootout
  winner?: Side;
}

export const needsWinner = (match: Match, { scores, forfeit }: ScoreEntry) =>
  match.shot && !forfeit && scores.A == scores.B;

export const getResult = (match: Match, entry: ScoreEntry) => {
  const { scores, forfeit, winner } = entry;
  // the winner of the shootout gets one more goal
  const getScore = (side: Side) =>
    forfeit
      ? 0
      : scores[side] + (needsWinner(match, entry) && winner == side ? 1 : 0);
  return {
    scoreA: getScore("A"),
    scoreB: getScore("B"),
    forfeitA: forfeit == "A",
    forfeitB: forfeit == "B",
  };
};

// typed like the clock of the rink, which counts down; saved from 0.
// Works both ways, negative in overtime
export const toClock = (minute: number, matchDuration?: number) =>
  matchDuration ? matchDuration - minute : minute;

export const isValidMinute = (text: string, matchDuration?: number) =>
  /^-?\d{1,3}$/.test(text) &&
  (matchDuration ? Number(text) <= matchDuration : Number(text) >= 0);

export type EventDraft = Pick<MatchEvent, "type"> & Partial<MatchEvent>;

// the fields give text, "" when they are empty
export const toNumber = (text: string) =>
  /^\d+$/.test(text.trim()) ? Number(text) : undefined;
