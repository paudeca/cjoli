import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getAdminIds,
  getResult,
  getRights,
  isAnyAdmin,
  isValidMinute,
  needsWinner,
  toClock,
  toNumber,
} from "./scoring.ts";

test("only an admin out of the simulation enters the real scores", () => {
  const config = (others) => ({ configs: [{ tourneyId: 1, ...others }] });
  const canScore = (user) => getRights(user, 1).canScore;
  assert.equal(canScore(undefined), false);
  assert.equal(canScore({ role: "PLAYER" }), false);
  assert.equal(canScore({ role: "ADMIN" }), true);
  assert.equal(canScore(config({ isAdmin: true })), true);
  assert.equal(getRights(config({ isAdmin: true }), 2).canScore, false);
  const simulation = config({ isAdmin: true, useCustomEstimate: true });
  assert.equal(canScore(simulation), false);
  assert.equal(getRights(simulation, 1).isAdmin, true);
  assert.equal(isAnyAdmin(config({ isAdmin: true })), true);
  assert.equal(isAnyAdmin(config({ isAdmin: false })), false);
  assert.deepEqual(getAdminIds(config({ isAdmin: true })), [1]);
  assert.deepEqual(getAdminIds({}), []);
});

test("gives one more goal to the winner of the shootout", () => {
  const entry = { scores: { A: 2, B: 2 }, winner: "B" };
  assert.equal(needsWinner({ shot: true }, entry), true);
  assert.deepEqual(getResult({ shot: true }, entry), {
    scoreA: 2,
    scoreB: 3,
    forfeitA: false,
    forfeitB: false,
  });
  // a draw is possible in this match
  assert.equal(needsWinner({ shot: false }, entry), false);
  assert.equal(getResult({ shot: false }, entry).scoreB, 2);
  // the winner was chosen, then the score has changed
  const changed = { scores: { A: 4, B: 2 }, winner: "B" };
  assert.equal(getResult({ shot: true }, changed).scoreB, 2);
});

test("a forfeit has no score and no shootout", () => {
  const entry = { scores: { A: 2, B: 2 }, forfeit: "A" };
  assert.equal(needsWinner({ shot: true }, entry), false);
  assert.deepEqual(getResult({ shot: true }, entry), {
    scoreA: 0,
    scoreB: 0,
    forfeitA: true,
    forfeitB: false,
  });
});

test("reads the clock of the rink", () => {
  assert.equal(toClock(5, 20), 15);
  assert.equal(toClock(toClock(5, 20), 20), 5);
  assert.equal(toClock(5), 5);
  assert.equal(isValidMinute("21", 20), false);
  assert.equal(isValidMinute("-2", 20), true);
  assert.equal(isValidMinute("-2"), false);
  assert.equal(isValidMinute(""), false);
  assert.equal(toNumber("0"), 0);
  assert.equal(toNumber(""), undefined);
});
