import assert from "node:assert/strict";
import { test } from "node:test";
import { getPlan } from "./plan.ts";

const config = { win: 3, neutral: 2, loss: 0, goalFor: 0 };
const match = (positionIdA, positionIdB, done = false) => ({
  ...{ positionIdA, positionIdB, done },
});
// the done matches only count for the number of games
const plan = (totals, toPlay, { index = 0, tourney = { config } } = {}) => {
  const scores = totals.map((total, i) => ({
    ...{ positionId: i + 1, total, game: i < 2 ? 1 : 0 },
  }));
  const squads = [
    { matches: [match(1, 2, true), ...toPlay.map(([a, b]) => match(a, b))] },
  ];
  return getPlan(tourney, squads, [scores, index]);
};

test("tells what is enough for the first place", () => {
  // 9 points against 6 with one match each: a draw is enough
  assert.deepEqual(
    plan(
      [9, 6, 0, 0],
      [
        [1, 3],
        [2, 4],
      ],
    ),
    {
      ...{ place: 1, enough: { wins: 0, draws: 1 }, limits: [], canTie: false },
    },
  );
  // nobody can catch it
  assert.deepEqual(
    plan(
      [9, 5, 0, 0],
      [
        [1, 3],
        [2, 4],
      ],
    ).enough,
    {
      ...{ wins: 0, draws: 0 },
    },
  );
  // the draw keeps the rival behind
  assert.deepEqual(plan([6, 5], [[1, 2]]).enough, { wins: 0, draws: 1 });
  assert.deepEqual(plan([5, 6], [[1, 2]]).enough, { wins: 1, draws: 0 });
});

test("tells what the rivals must not do", () => {
  // 9 at best, the first one has 8 and one more match
  assert.deepEqual(
    plan(
      [6, 8, 0, 0],
      [
        [1, 3],
        [2, 4],
      ],
    ),
    {
      place: 1,
      enough: undefined,
      limits: [{ positionId: 2, points: 1, count: 1, against: 4 }],
      canTie: true,
    },
  );
});

test("gives the best place when the first one is out of reach", () => {
  assert.deepEqual(plan([3, 9, 5, 0], [[1, 4]], {}), {
    ...{ place: 2, enough: { wins: 1, draws: 0 }, limits: [], canTie: false },
  });
  // both rivals have 6 and play together: one of them goes over 6, or both
  const both = plan(
    [3, 6, 6, 0],
    [
      [1, 4],
      [2, 3],
    ],
  );
  assert.equal(both.place, 2);
  assert.equal(both.enough, undefined);
});

test("says nothing when it cannot be sure", () => {
  const goals = { tourney: { config: { ...config, goalFor: 0.1 } } };
  assert.equal(plan([6, 3], [[1, 2]], goals), undefined);
  assert.equal(plan([6, 3, 0], [[2, 3]]), undefined);
  // a simulated match is already in the scores
  const scores = [1, 2].map((positionId) => ({
    positionId,
    total: 3,
    game: 1,
  }));
  const squads = [{ matches: [match(1, 2)] }];
  assert.equal(getPlan({ config }, squads, [scores, 0]), undefined);
});

// the same answers as when all the results are tried
test("finds the same place as all the possible results", () => {
  const pairs = [
    [1, 2],
    [1, 3],
    [2, 3],
    [2, 4],
    [3, 4],
    [4, 5],
    [2, 5],
  ];
  const values = [
    [3, 0],
    [2, 2],
    [0, 3],
  ];
  for (let seed = 1; seed < 40; seed++) {
    const totals = [5, 4, 3, 2, 1].map((n) => (seed * n * 7) % 11);
    const { place, enough } = plan(totals, pairs);
    let best = 9;
    for (let n = 0; n < 3 ** pairs.length; n++) {
      const end = [...totals];
      const own = { wins: 0, draws: 0 };
      pairs.forEach(([a, b], i) => {
        const [forA, forB] = values[Math.floor(n / 3 ** i) % 3];
        end[a - 1] += forA;
        end[b - 1] += forB;
        if (a == 1) own.wins += forA == 3;
        if (a == 1) own.draws += forA == 2;
      });
      best = Math.min(best, 1 + end.filter((p) => p > end[0]).length);
      // enough: also when a rival is ahead with the same points
      if (enough && own.wins == enough.wins && own.draws == enough.draws) {
        assert.ok(1 + end.slice(1).filter((p) => p >= end[0]).length <= place);
      }
    }
    assert.equal(place, best);
  }
});
