import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createGetTeam,
  getFinalRanks,
  getResult,
  getRounds,
  getTeamStats,
} from "./ranking.ts";

const match = (id, matchType, matchOrder, done = true) => ({
  id,
  matchType,
  matchOrder,
  done,
});

const createRanking = (uid = "test", done = true) => ({
  tourney: {
    uid,
    teams: [
      { id: 1, name: "Caen", logo: "caen.png", datas: { name: "Noir" } },
      { id: 2, name: "Rouen", datas: null },
    ],
    phases: [
      {
        id: 1,
        squads: [
          {
            id: 10,
            positions: [
              { id: 100, teamId: 1 },
              { id: 101, teamId: 2 },
              { id: 102, teamId: 0, name: "1er Poule A" },
            ],
            matches: [match(1, "Final", 1, done)],
          },
        ],
      },
    ],
    ranks: [
      { id: 1, order: 1, squadId: 10, value: 1 },
      { id: 2, order: 2, squadId: 10, value: 2 },
      { id: 3, order: 3, squadId: 99, value: 1 },
    ],
  },
  scores: {
    scoreSquads: [
      { squadId: 10, scores: [{ positionId: 101 }, { positionId: 100 }] },
    ],
  },
});

test("names a team like the web", () => {
  const getTeam = createGetTeam(createRanking());
  assert.deepEqual(getTeam(100), {
    id: 1,
    name: "Caen Noir",
    logos: ["caen.png"],
    isMine: false,
  });
  assert.equal(getTeam(101).name, "Rouen");
  assert.equal(getTeam(102).name, "1er Poule A");
  assert.equal(getTeam(undefined, "Vainqueur").name, "Vainqueur");
  assert.equal(createGetTeam(createRanking("cholet2027"))(100).name, "Noir");
});

test("orders the rounds up to the final", () => {
  const matches = [
    match(1, "Final", 2),
    match(2, "Semi", 1),
    match(3, "Final", 1),
    match(4, "Normal", 0),
  ];
  assert.deepEqual(
    getRounds({ matches }).map((round) => round.map((m) => m.id)),
    [[2], [3, 1]],
  );
});

test("gives the final ranking once every match is done", () => {
  assert.deepEqual(
    getFinalRanks(createRanking()).map((r) => r.positionId),
    [101, 100, undefined],
  );
  assert.deepEqual(getFinalRanks(createRanking("test", false)), []);
});

test("finds the winner of a match", () => {
  const score = { scoreA: 2, scoreB: 2, winnerA: false, winnerB: false };
  assert.equal(getResult(score, true), "draw");
  assert.equal(getResult({ ...score, winnerB: true }, true), "loss");
  assert.equal(getResult({ ...score, winnerB: true }, false), "win");
  assert.equal(getResult({ ...score, scoreA: 3 }, true), "win");
  const forfeit = { ...score, forfeitA: true, forfeitB: false };
  assert.equal(getResult(forfeit, true), "loss");
  assert.equal(getResult(forfeit, false), "win");
});

test("gives the statistics of a team by match and its rank", () => {
  const score = {
    game: 4,
    win: 1,
    goalFor: 9,
    goalDiff: -5,
    // the first one is 0
    ranks: { win: { rank: 0 }, goalFor: { rank: 5 } },
  };
  const getStat = (others, key) =>
    getTeamStats({}, { ...score, ...others }).find((s) => s.key == key);
  assert.deepEqual(getStat({}, "win"), {
    key: "win",
    info: "Victoires",
    value: 1,
    ratio: "25 %",
    rank: "🥇 1er",
  });
  const goals = getStat({}, "goalFor");
  assert.deepEqual([goals.ratio, goals.rank], ["2,3 / match", "6e"]);
  assert.equal(getStat({}, "goalDiff").ratio, "-1,3 / match");
  assert.equal(getStat({}, "game").ratio, "");
  // no match played yet
  const none = getStat({ game: 0, win: 0 }, "win");
  assert.deepEqual([none.ratio, none.rank], ["", ""]);
});
