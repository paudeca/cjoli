import { expect, it } from "vitest";
import {
  Match,
  MatchEvent,
  PlayerHistory,
  Team,
  TeamPlayer,
} from "../../../models";
import { getPlayerStats } from "../../match/matchSheet";
import { getPlayerMatches, getScorers, getSeasonStats } from "../players";

const goal = (player: number, assist1?: number) =>
  ({ type: "Goal", team: "A", player, assist1 }) as MatchEvent;

it("ranks the scorers of all the teams", () => {
  const teams = [
    [goal(9, 7), goal(9)],
    [goal(9), goal(4), goal(4)],
  ].map((events, i) => ({
    team: { id: i + 1 } as Team,
    players: getPlayerStats([{ number: 9, name: "Dupont" }], events),
  }));
  const list = (key: "goals" | "assists") =>
    getScorers(teams, key).map((p) => [p.rank, p.team.id, p.number, p[key]]);
  expect(list("goals")).toEqual([
    [1, 2, 4, 2],
    [1, 1, 9, 2],
    [3, 2, 9, 1],
  ]);
  // public page: no name of a child
  expect(getScorers(teams, "goals").map((p) => p.name)).toEqual(["", "", ""]);
  expect(list("assists")).toEqual([[1, 1, 7, 1]]);
});

it("finds the matches and the seasons of a player, whatever its number", () => {
  const sheets = [[goal(12)], [goal(9)]].map((events, i) => ({
    match: { id: i + 1 } as Match,
    events,
  }));
  const matches = getPlayerMatches(
    [{ number: 12, playerId: 5 }, { number: 9 }],
    sheets,
    // the usual number
    { number: 9, playerId: 5 },
  );
  expect(matches.map((m) => m.match.id)).toEqual([1]);

  const roster = [
    { id: 1, playerId: 5, name: "Dupont", number: 9, isAbsent: false },
  ] as TeamPlayer[];
  const history = [
    { season: "2025/2026", numbers: {}, events: [goal(9)] },
    { season: "2026/2027", numbers: { 1: 12 }, events: [goal(12), goal(9)] },
    { season: "2027/2028", numbers: {}, events: [] },
  ].map((h) => ({ startTime: "2026-01-01", absents: [], ...h })) as unknown;
  expect(
    getSeasonStats(roster, history as PlayerHistory[], 5).map((s) => [
      s.season,
      s.goals,
    ]),
  ).toEqual([
    ["2026/2027", 1],
    ["2025/2026", 1],
  ]);
});
