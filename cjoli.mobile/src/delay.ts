import type { Match, Tourney } from "../../cjoli.client/src/models";

const getMatches = ({ phases }: Tourney) =>
  phases.flatMap((phase) => phase.squads).flatMap((squad) => squad.matches);

export const getLocations = (tourney: Tourney) =>
  [
    ...new Set(getMatches(tourney).flatMap(({ location }) => location || [])),
  ].sort((a, b) => a.localeCompare(b));

// the ones that the server moves too: same day, same place, not played.
// The times have no time zone: compared as text
export const getNextMatches = (tourney: Tourney, match: Match) => {
  const time = `${match.time}`;
  return getMatches(tourney).filter(
    (m) =>
      !m.done &&
      `${m.time}` > time &&
      `${m.time}`.slice(0, 10) == time.slice(0, 10) &&
      (m.location ?? "") == (match.location ?? ""),
  );
};

// 9:30, 09h30 or 930, in minutes since midnight
export const parseTime = (text: string) => {
  const [, hours, minutes] = /^(\d{1,2})\D?(\d{2})$/.exec(text.trim()) ?? [];
  if (!hours || Number(hours) > 23 || Number(minutes) > 59) return undefined;
  return Number(hours) * 60 + Number(minutes);
};

export const formatTime = (minutes: number) =>
  [Math.floor(minutes / 60), minutes % 60]
    .map((n) => `${n}`.padStart(2, "0"))
    .join(":");
