import dayjs from "dayjs";
import { Match, Phase, Squad } from "../../models";
import { isLiveMatch } from "../match/matchSheet";

// the lines which fit on one screen
export const MATCHES = 6;
export const TEAMS = 8;
// a short list is written larger, with the place for three lines by name
export const LARGE = "text-[1.3em] [&_.line-clamp-2]:line-clamp-3";

export const byTime = (a: Match, b: Match) => dayjs(a.time).diff(b.time);

// the last match started on each rink, unless it is finished, and the next ones
export const getNow = (matches: Match[], now = dayjs()) => {
  const sorted = [...matches].sort(byTime);
  const today = sorted.filter((m) => now.isSame(m.time, "day"));
  // a match can start early
  const started = today.filter((m) => isLiveMatch(m) || !now.isBefore(m.time));
  const rinks = [...new Set(started.map((m) => m.location ?? ""))];
  const current = rinks.flatMap((rink) => {
    const onRink = started.filter((m) => (m.location ?? "") == rink);
    const match = onRink.filter(isLiveMatch).at(-1) ?? onRink.at(-1);
    // a score never entered does not last all the evening
    const isOver =
      !match ||
      match.done ||
      (!isLiveMatch(match) && now.diff(match.time, "hour") >= 1);
    return isOver ? [] : [match];
  });
  const next = sorted.filter(
    (m) => !m.done && now.isBefore(m.time) && !current.includes(m),
  );
  // no more than five lines
  return {
    current: current.slice(0, 3),
    next: next.slice(0, current.length > 2 ? 2 : 3),
  };
};

export const getResults = (matches: Match[]) =>
  matches
    .filter((m) => m.done)
    .sort(byTime)
    .reverse()
    .slice(0, MATCHES);

// the phases being played, else the last one played, else the first one
export const getActivePhases = (phases: Phase[]) => {
  const count = (phase: Phase, done: boolean) =>
    phase.squads.flatMap((s) => s.matches).filter((m) => m.done == done).length;
  const active = phases.filter((p) => count(p, true) && count(p, false));
  if (active.length) return active;
  const last = phases.filter((p) => count(p, true)).at(-1) ?? phases[0];
  return last ? [last] : [];
};

// the ranking says nothing in a final, or before the first match of a small group
export const hasMatches = ({ type, matches }: Squad) =>
  type == "Bracket" ||
  matches.length == 1 ||
  (matches.length > 0 &&
    matches.length <= MATCHES &&
    !matches.some((m) => m.done));

// a long list on several screens of about the same size
export const getPages = <T>(items: T[], size: number): T[][] => {
  const length = Math.ceil(items.length / Math.ceil(items.length / size));
  return items.length
    ? [items.slice(0, length), ...getPages(items.slice(length), size)]
    : [];
};
