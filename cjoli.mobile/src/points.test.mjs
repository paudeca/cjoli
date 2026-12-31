import assert from "node:assert/strict";
import { test } from "node:test";
import dayjs from "dayjs";
import { getChances, getPointRows, getTies } from "./points.ts";

const score = (positionId, total, others) => ({
  ...{ positionId, total, game: 2, win: 1, neutral: 0, loss: 1, goalFor: 5 },
  ...{ goalDiff: 0, sources: {} },
  ...others,
});
const match = (positionIdA, positionIdB, others) => ({
  ...{ positionIdA, positionIdB, scoreA: 3, scoreB: 1, done: true },
  ...others,
});
const tourney = {
  config: { win: 3, neutral: 2, loss: 0, forfeit: -2, goalFor: 0 },
  endTime: "2027-01-03T18:00:00",
};

test("tells where the points come from", () => {
  const squads = [
    {
      positions: [
        { id: 1, penalty: 0 },
        { id: 2, penalty: 1 },
      ],
      matches: [match(1, 2), match(2, 3, { forfeitA: true })],
    },
  ];
  const rows = (s, t = tourney) => getPointRows(t, squads, s);
  assert.deepEqual(rows(score(1, 11, { win: 3, neutral: 1, loss: 3 })), [
    { label: "3 victoires × 3", value: 9 },
    { label: "1 nul × 2", value: 2 },
    { label: "3 défaites × 0", value: 0 },
  ]);
  // a forfeit is a loss which costs more
  assert.deepEqual(rows(score(2, 0, { loss: 2 })), [
    { label: "1 victoire × 3", value: 3 },
    { label: "1 défaite × 0", value: 0 },
    { label: "Forfait : 1 × -2", value: -2 },
    { label: "Points retirés", value: -1 },
  ]);
  // each goal can count, and a rule can add its own points
  const goals = { config: { ...tourney.config, goalFor: 0.1 } };
  assert.deepEqual(rows(score(1, 4.5, { loss: 0 }), goals), [
    { label: "1 victoire × 3", value: 3 },
    { label: "Buts marqués : 5 × 0.1", value: 0.5 },
    { label: "Autres points", value: 1 },
  ]);
});

test("tells why a team is ahead with the same points", () => {
  const squads = [
    { positions: [], matches: [match(2, 1), match(3, 4, { done: false })] },
  ];
  const tie = (type) => ({ type });
  const scores = [
    score(1, 9, { sources: { 2: tie("total") } }),
    score(2, 6, {
      sources: { 1: tie("total"), 3: tie("goalDiff") },
      goalDiff: 4,
    }),
    score(3, 6, { sources: { 2: tie("goalDiff"), 4: tie("equal") } }),
    score(4, 6, { sources: { 3: tie("equal") } }),
  ];
  const get = (list, i) => getTies(tourney, squads, [list, i]);
  assert.deepEqual(get(scores, 0), []);
  assert.deepEqual(get(scores, 1), [
    {
      positionId: 3,
      place: "ahead",
      reason: "Différence de buts 4 contre 0",
    },
  ]);
  assert.deepEqual(
    get(scores, 2).map(({ place, reason }) => [place, reason]),
    [
      ["behind", "Différence de buts 0 contre 4"],
      ["equal", ""],
    ],
  );
  // its score first
  const direct = [
    score(2, 6, { sources: { 1: tie("direct") } }),
    score(1, 6, { sources: { 2: tie("direct") } }),
  ];
  assert.equal(get(direct, 0)[0].reason, "Match direct 3 – 1");
  assert.equal(get(direct, 1)[0].reason, "Match direct 1 – 3");
  // nothing to explain before the first match
  const before = direct.map((s) => ({ ...s, game: 0 }));
  assert.deepEqual(get(before, 0), []);
});

test("tells what a team can still do", () => {
  const matches = [1, 2, 3, 4].map(() => match(1, 2));
  const squads = [{ positions: [], matches }];
  const scores = [score(3, 14), score(1, 11), score(2, 11)];
  const get = (i, date = "2027-01-02", t = tourney) =>
    getChances(t, squads, [scores, i], dayjs(date));
  assert.deepEqual(get(1), {
    remaining: 2,
    max: 17,
    gaps: [{ positionId: 3, isAhead: false, points: 3 }],
  });
  assert.deepEqual(
    get(2).gaps.map((g) => g.points),
    [3, 0],
  );
  // each goal counts: no maximum
  const goals = { ...tourney, config: { win: 3, goalFor: 0.1 } };
  assert.equal(get(1, "2027-01-02", goals).max, undefined);
  // over, or no more matches
  assert.equal(get(1, "2027-01-05"), undefined);
  assert.equal(get(0), undefined);
});
