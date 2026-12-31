import dayjs from "dayjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { getTeamSeasons } from "./seasons.ts";

const tourney = (season, startTime) => ({
  season,
  startTime,
  endTime: startTime,
});
const result = (game, win) => ({
  ...{ game, win, neutral: 0, loss: game - win, total: 8 },
});

test("groups the tourneys of a team by season", () => {
  const tourneys = [
    tourney("2024/2025", "2025-01-10"),
    tourney("2025/2026", "2025-10-10"),
    tourney("2025/2026", "2026-01-10"),
    // another team of the club
    tourney("2023/2024", "2024-01-10"),
    tourney("2026/2027", "2027-01-02"),
  ];
  const get = (results) =>
    getTeamSeasons(tourneys, results, dayjs("2026-12-31")).map((s) => [
      ...[s.season, s.game, s.winShare],
      s.tourneys.map((r) => r.tourney.startTime),
    ]);
  const results = [result(4, 1), result(5, 2), result(5, 5), result(0, 0)];
  assert.deepEqual(get(results), [
    ["2026/2027", 0, undefined, ["2027-01-02"]],
    ["2025/2026", 10, 0.7, ["2026-01-10", "2025-10-10"]],
    ["2024/2025", 4, 0.25, ["2025-01-10"]],
  ]);
  // not loaded yet: no share, but the tourney is there
  assert.deepEqual(get([results[0], undefined, results[2], results[3]])[1], [
    "2025/2026",
    5,
    undefined,
    ["2026-01-10", "2025-10-10"],
  ]);
});
