import assert from "node:assert";
import { test } from "node:test";
import { getMoves, getTeamPath, toSimulated } from "./simulation.ts";

const position = (id, teamId) => ({ id, teamId });
const match = (id, positionIdA, positionIdB, estimate, done = false) => ({
  id,
  positionIdA,
  positionIdB,
  estimate,
  done,
  scoreA: 0,
  scoreB: 0,
  time: `2027-01-0${id}T10:00:00`,
});
const score = (positionId, rank) => ({ positionId, rank });
const create = (ranks) => ({
  tourney: {
    phases: [
      {
        squads: [
          {
            id: 1,
            order: 1,
            type: "Ranking",
            positions: [position(10, 1), position(20, 2)],
            matches: [match(1, 10, 20), match(2, 20, 10)],
          },
        ],
      },
      {
        squads: [
          {
            id: 2,
            order: 1,
            type: "Bracket",
            positions: [position(30, 1), position(40, 3), position(50, 1)],
            matches: [match(4, 50, 60), match(3, 30, 40)],
          },
        ],
      },
    ],
  },
  scores: { scoreSquads: [{ squadId: 1, scores: ranks }] },
});

test("only a match to play takes the estimated score", () => {
  const estimate = { scoreA: 3, scoreB: 1 };
  const { scoreA, scoreB, done } = toSimulated(match(1, 1, 2, estimate));
  assert.deepEqual([scoreA, scoreB, done], [3, 1, true]);
  assert.equal(toSimulated(match(1, 1, 2, estimate, true)).scoreA, 0);
  assert.equal(toSimulated(match(1, 1, 2)).done, false);
});

test("the path goes from the group to the final", () => {
  const ranking = create([score(20, 1), score(10, 2)]);
  assert.deepEqual(
    getTeamPath(ranking, 1).map((s) => s.rank ?? s.match.id),
    [2, 3, 4],
  );
  assert.deepEqual(
    getTeamPath(ranking, 2).map((s) => s.rank ?? s.match.id),
    [1],
  );
});

test("the places won and lost", () => {
  const before = [score(20, 1), score(10, 2)];
  const after = [score(10, 1), score(20, 2)];
  const moves = getMoves([create(after), after], [create(before), before]);
  assert.deepEqual([moves.get(10), moves.get(20)], [1, -1]);
});
