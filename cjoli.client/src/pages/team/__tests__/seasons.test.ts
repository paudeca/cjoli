import dayjs from "dayjs";
import { expect, it } from "vitest";
import { Tourney, TourneyResult } from "../../../models";
import { getTeamSeasons } from "../seasons";

const tourney = (season: string, startTime: string) =>
  ({ season, startTime, endTime: startTime }) as unknown as Tourney;
const result = (game: number, win: number) => ({
  ...{ game, win, neutral: 0, loss: game - win, total: 8 },
});

it("groups the tourneys of a team by season", () => {
  const tourneys = [
    tourney("2024/2025", "2025-01-10"),
    tourney("2025/2026", "2025-10-10"),
    tourney("2025/2026", "2026-01-10"),
    // another team of the club
    tourney("2023/2024", "2024-01-10"),
    tourney("2026/2027", "2027-01-02"),
  ];
  const get = (results: (TourneyResult | undefined)[]) =>
    getTeamSeasons(tourneys, results, dayjs("2026-12-31")).map((s) => [
      ...[s.season, s.game, s.winShare],
      s.tourneys.map((r) => r.tourney.startTime),
    ]);
  const results = [result(4, 1), result(5, 2), result(5, 5), result(0, 0)];
  expect(get(results)).toEqual([
    ["2026/2027", 0, undefined, ["2027-01-02"]],
    ["2025/2026", 10, 0.7, ["2026-01-10", "2025-10-10"]],
    ["2024/2025", 4, 0.25, ["2025-01-10"]],
  ]);
  // not loaded yet: no share, but the tourney is there
  expect(get([results[0], undefined, results[2], results[3]])[1]).toEqual([
    "2025/2026",
    5,
    undefined,
    ["2026-01-10", "2025-10-10"],
  ]);
});
