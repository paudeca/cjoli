import assert from "node:assert/strict";
import { test } from "node:test";
import { getAverage, getStrengths } from "./averages.ts";

const score = (game, goalFor, goalAgainst, ranks = {}) => ({
  game,
  goalFor,
  goalAgainst,
  goalDiff: 1,
  shutOut: 0,
  ranks,
});

test("compares a team with the average, by match", () => {
  const all = score(20, 40, 40);
  // the best team has 5 goals by match
  const team = score(4, 16, 4, { goalFor: { maxRatio: 5 } });
  assert.deepEqual(getAverage("goalFor", team, all), {
    value: 0.8,
    average: 0.4,
    isBetter: true,
  });
  // fewer is better
  assert.deepEqual(getAverage("goalAgainst", team, all), {
    value: 0.5,
    average: 1,
    isBetter: true,
  });
  assert.deepEqual(
    getAverage("goalAgainst", score(4, 0, 12), all).isBetter,
    false,
  );
  // nothing to compare
  assert.deepEqual(getAverage("goalDiff", team, all), undefined);
  assert.deepEqual(getAverage("shutOut", team, all), undefined);
  assert.deepEqual(getAverage("goalFor", team), undefined);
});

test("tells the strengths only", () => {
  const all = score(20, 40, 40);
  const get = (game, goalFor, goalAgainst) =>
    getStrengths(score(game, goalFor, goalAgainst), all).map((s) => [
      s.key,
      s.factor,
    ]);
  assert.deepEqual(get(4, 16, 4), [
    ["attack", 2],
    ["defence", 2],
  ]);
  // as the others, or worse: not a word
  assert.deepEqual(get(4, 9, 8), []);
  assert.deepEqual(get(4, 2, 20), []);
  // no goal against, or not a single goal
  assert.deepEqual(get(4, 0, 0), [["defence", undefined]]);
  // too early
  assert.deepEqual(get(3, 12, 0), []);
});
