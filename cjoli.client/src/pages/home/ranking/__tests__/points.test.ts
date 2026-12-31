import dayjs from "dayjs";
import { describe, expect, it } from "vitest";
import { Match, Score, Squad, Tourney } from "../../../../models";
import { getPlan } from "../plan";
import { getChances, getPointRows, getTies } from "../points";

const tourney = {
  config: { win: 3, neutral: 2, loss: 0, forfeit: -2, goalFor: 0 },
  endTime: new Date("2027-01-03T18:00:00"),
} as Tourney;

const match = (positionIdA: number, positionIdB: number, values = {}) =>
  ({
    ...{ positionIdA, positionIdB, scoreA: 3, scoreB: 1, done: true },
    ...values,
  }) as Match;

const score = (positionId: number, total: number, values = {}) =>
  ({
    ...{ positionId, total, game: 1, win: 1, neutral: 0, loss: 1 },
    ...values,
  }) as Score;

const getSquads = (matches: Match[], penalty = 0) =>
  [{ matches, positions: [{ id: 1, penalty }] }] as Squad[];

describe("Points of a team", () => {
  it("counts the forfeits and the removed points", () => {
    const squads = getSquads([match(2, 1), match(1, 3, { forfeitA: true })], 1);
    const scores = [score(1, 0, { loss: 2 })];
    const rows = getPointRows({ tourney, squads, scores, index: 0 });
    expect(rows.results.map((r) => [r.key, r.count, r.value])).toEqual([
      ["win", 1, 3],
      ["loss", 1, 0],
      ["forfeit", 1, -2],
    ]);
    expect(rows).toMatchObject({ removed: 1, other: 0 });
  });

  it("explains the ties only", () => {
    const sources = (id: number, type: string) => ({
      sources: { [id]: { type } },
    });
    const scores = [
      score(1, 6, sources(2, "direct")),
      score(2, 6, {
        sources: { 1: { type: "direct" }, 3: { type: "total" } },
      }),
      score(3, 5, sources(2, "total")),
    ];
    const squads = getSquads([match(1, 2), match(2, 3)]);
    const get = (index: number) =>
      getTies({ tourney, squads, scores, index }).map((tie) => [
        tie.other.positionId,
        tie.place,
        tie.matches.length,
      ]);
    expect(get(0)).toEqual([[2, "ahead", 1]]);
    expect(get(1)).toEqual([[1, "behind", 1]]);
    expect(get(2)).toEqual([]);
  });

  it("tells what is still possible", () => {
    const toPlay = { done: false };
    const squads = getSquads([
      match(1, 2),
      match(1, 3, toPlay),
      match(2, 4, toPlay),
    ]);
    const scores = [
      score(2, 8),
      score(1, 6),
      score(3, 0, { game: 0 }),
      score(4, 0, { game: 0 }),
    ];
    const table = { tourney, squads, scores, index: 1 };
    expect(getChances(table, dayjs("2027-01-02"))).toEqual({
      remaining: 1,
      max: 9,
      gaps: [{ positionId: 2, points: 2 }],
    });
    expect(getChances(table, dayjs("2027-01-05"))).toBeUndefined();
    // first if the other one takes one point at most: it must lose
    expect(getPlan(tourney, squads, [scores, 1])).toMatchObject({
      place: 1,
      enough: undefined,
      limits: [{ positionId: 2, points: 1, against: 4 }],
    });
    expect(getPlan(tourney, squads, [scores, 0])).toMatchObject({
      place: 1,
      enough: { wins: 0, draws: 1 },
    });
  });
});
