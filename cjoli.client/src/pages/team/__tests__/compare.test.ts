import { describe, expect, it } from "vitest";
import { Match, Score, Team } from "../../../models";
import { compareMatches, compareStat, getLeader } from "../compare";

const match = (
  [id, positionIdA, positionIdB]: number[],
  [scoreA, scoreB]: number[],
  values?: Partial<Match>,
) =>
  ({
    id,
    done: true,
    time: `2026-01-0${id}T10:00:00`,
    positionIdA,
    positionIdB,
    scoreA,
    scoreB,
    ...values,
  }) as Match;

describe("Comparison of two teams", () => {
  it("compares the statistics by match", () => {
    const scores = [
      { game: 4, win: 1, goalAgainst: 4, goalDiff: 0, shutOut: 0 },
      { game: 2, win: 2, goalAgainst: 3, goalDiff: -1, shutOut: 0 },
    ] as Score[];
    // the shares fill the bar
    expect(compareStat("win", scores)).toEqual({ best: 1, bars: [0.2, 0.8] });
    // fewer is better
    expect(compareStat("goalAgainst", scores).best).toBe(0);
    // no bar for zeros, nor for a difference
    expect(compareStat("shutOut", scores)).toEqual({});
    expect(compareStat("goalDiff", scores)).toEqual({ best: 0 });
    // the other one has not played
    expect(compareStat("win", [scores[0], undefined])).toEqual({});
  });

  it("tells who leads", () => {
    expect(getLeader([{ best: 1 }, { best: 1 }, { best: 0 }, {}])).toEqual({
      index: 1,
      count: 2,
      total: 3,
    });
    expect(getLeader([{ best: 1 }, { best: 0 }])!.index).toBeUndefined();
    expect(getLeader([{}])).toBeUndefined();
  });

  it("compares the matches", () => {
    const matches = [
      match([5, 3, 1], [0, 0], { forfeitA: true }),
      match([1, 1, 3], [2, 0]),
      match([2, 3, 2], [1, 1], { winnerB: true }),
      match([3, 2, 1], [4, 1]),
      match([4, 1, 4], [0, 0]),
      match([6, 1, 2], [0, 0], { done: false }),
    ];
    const { duels, forms, opponents } = compareMatches(
      matches,
      [1, 2],
      ({ positionId }) => ({ id: positionId }) as Team,
    );
    // the score of the first team on the left
    expect(duels.map((r) => `${r.result} ${r.score}`)).toEqual(["loss 1 – 4"]);
    expect(forms.map((form) => form.map((r) => r.result))).toEqual([
      ["win", "loss", "draw", "win"],
      ["win", "win"],
    ]);
    // not the team 4, which only played the first one
    expect(
      opponents.map((o) => [o.id, o.results.map((r) => r.length)]),
    ).toEqual([[3, [2, 1]]]);
  });
});
