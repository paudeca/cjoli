import { expect, it } from "vitest";
import { Score } from "../../../models";
import { getAverage, getStrengths } from "../averages";

const score = (game: number, goalFor: number, goalAgainst: number) =>
  ({
    game,
    goalFor,
    goalAgainst,
    goalDiff: 1,
    shutOut: 0,
  }) as unknown as Score;

it("compares a team with the average, by match", () => {
  const all = score(20, 40, 40);
  // the best team has 5 goals by match
  const team = {
    ...score(4, 16, 4),
    ranks: { goalFor: { maxRatio: 5 } },
  } as unknown as Score;
  expect(getAverage("goalFor", team, all)).toEqual({
    value: 0.8,
    average: 0.4,
    isBetter: true,
  });
  // fewer is better
  expect(getAverage("goalAgainst", team, all)).toEqual({
    value: 0.5,
    average: 1,
    isBetter: true,
  });
  expect(getAverage("goalAgainst", score(4, 0, 12), all)?.isBetter).toEqual(
    false,
  );
  // nothing to compare
  expect(getAverage("goalDiff", team, all)).toEqual(undefined);
  expect(getAverage("shutOut", team, all)).toEqual(undefined);
  expect(getAverage("goalFor", team)).toEqual(undefined);
});

it("tells the strengths only", () => {
  const all = score(20, 40, 40);
  const get = (game: number, goalFor: number, goalAgainst: number) =>
    getStrengths(score(game, goalFor, goalAgainst), all).map((s) => [
      s.key,
      s.factor,
    ]);
  expect(get(4, 16, 4)).toEqual([
    ["attack", 2],
    ["defence", 2],
  ]);
  // as the others, or worse: not a word
  expect(get(4, 9, 8)).toEqual([]);
  expect(get(4, 2, 20)).toEqual([]);
  // no goal against, or not a single goal
  expect(get(4, 0, 0)).toEqual([["defence", undefined]]);
  // too early
  expect(get(3, 12, 0)).toEqual([]);
});
