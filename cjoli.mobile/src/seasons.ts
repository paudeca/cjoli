import dayjs from "dayjs";
import type { Tourney, TourneyResult } from "../../cjoli.client/src/models";

// the tourneys of a team by season, the last one first. results: in the order
// of the tourneys, undefined while they are not loaded
export const getTeamSeasons = (
  tourneys: Tourney[],
  results: (TourneyResult | undefined)[],
  now = dayjs(),
) => {
  const rows = tourneys
    .map((tourney, i) => ({
      tourney,
      result: results[i],
      isPast: now.isAfter(tourney.endTime),
      isComing: now.isBefore(tourney.startTime),
    }))
    // without a match, another team of the club played it
    .filter(({ isPast, result }) => !isPast || result?.game != 0)
    .sort((a, b) => dayjs(b.tourney.startTime).diff(a.tourney.startTime));
  const seasons = [...new Set(rows.map((r) => r.tourney.season || ""))].sort(
    (a, b) => b.localeCompare(a),
  );
  return seasons.map((season) => {
    const list = rows.filter((r) => (r.tourney.season || "") == season);
    const started = list.filter((r) => !r.isComing);
    const sum = (key: "game" | "win") =>
      started.reduce((acc, { result }) => acc + (result?.[key] ?? 0), 0);
    const game = sum("game");
    const isKnown = game > 0 && started.every(({ result }) => result);
    return {
      season,
      tourneys: list,
      game,
      // a season half loaded would show a wrong share
      winShare: isKnown ? sum("win") / game : undefined,
    };
  });
};
