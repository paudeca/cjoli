import assert from "node:assert/strict";
import { test } from "node:test";
import { getComparedMatches, getComparedStats, getLeader } from "./compare.ts";

test("compares the statistics by match", () => {
  const score = (game, win, goalAgainst) => ({
    ...{ game, win, goalAgainst, total: win * 2, neutral: 0, loss: game - win },
    ...{ goalFor: game, shutOut: 0, goalDiff: game - goalAgainst },
  });
  const ranking = {
    tourney: {},
    scores: {
      scoreTeams: { 1: score(4, 2, 4), 2: score(2, 2, 3) },
      scoreTeamsSeason: { 1: score(4, 2, 4) },
    },
  };
  const get = (period, key) => {
    const { values, best, bars } = getComparedStats(
      ranking,
      [1, 2],
      period,
    ).find((row) => row.key == key);
    return [...values.map(({ value }) => value), best, bars];
  };
  // as many wins, in fewer matches
  assert.deepEqual(get("tourney", "win"), [2, 2, 1, [0.5 / 1.5, 1 / 1.5]]);
  // fewer is better
  assert.deepEqual(get("tourney", "goalAgainst"), [4, 3, 0, [0.4, 0.6]]);
  assert.deepEqual(get("tourney", "goalFor"), [4, 2, undefined, [0.5, 0.5]]);
  // no bar for zeros, nor for a difference
  assert.deepEqual(get("tourney", "shutOut"), [0, 0, undefined, undefined]);
  assert.deepEqual(get("tourney", "goalDiff"), [0, -1, 0, undefined]);
  // the other one has not played
  assert.deepEqual(get("season", "win"), [2, "-", undefined, undefined]);
  assert.deepEqual(getComparedStats(ranking, [1, 2], "allTime"), []);

  // points, wins and losses against goals against and the difference
  assert.deepEqual(getLeader(getComparedStats(ranking, [1, 2], "tourney")), {
    index: 1,
    count: 3,
    total: 5,
  });
  assert.equal(getLeader([]), undefined);
});

test("compares the matches", () => {
  const match = (id, positionIdA, positionIdB, scoreA, scoreB, others) => ({
    ...{ id, positionIdA, positionIdB, scoreA, scoreB, done: true },
    time: `2026-01-0${id}T10:00:00`,
    ...others,
  });
  const tourney = {
    phases: [
      {
        events: [],
        squads: [
          {
            matches: [
              match(1, 1, 3, 2, 0),
              match(2, 3, 2, 1, 1, { winnerB: true }),
              match(3, 2, 1, 4, 1),
              match(4, 1, 4, 0, 0),
              match(5, 3, 1, 0, 0, { forfeitA: true }),
              match(6, 1, 2, 0, 0, { done: false }),
            ],
          },
        ],
      },
    ],
  };
  const { duels, forms, opponents } = getComparedMatches(
    tourney,
    [1, 2],
    (id) => ({ id }),
  );
  const get = (results) => results.map((r) => `${r.result} ${r.label}`);
  // the score of the first team on the left
  assert.deepEqual(get(duels), ["loss 1 – 4"]);
  assert.deepEqual(
    forms.map((form) => form.map((r) => r.result)),
    [
      ["win", "loss", "draw", "win"],
      ["win", "win"],
    ],
  );
  // not the team 4, which only played the first one
  assert.deepEqual(
    opponents.map(({ id, results }) => [id, ...results.map(get)]),
    [[3, ["win 2 – 0", "win Forfait"], ["win 1 – 1 t.a.b."]]],
  );
});
