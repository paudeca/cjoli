import assert from "node:assert/strict";
import { test } from "node:test";
import dayjs from "dayjs";
import {
  createGetTeam,
  getComparison,
  getFinalRanks,
  getResult,
  getBlocks,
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

test("leads each side of a bracket to its final", () => {
  const ids = (matches) =>
    getBlocks(matches).map(({ sides, finals }) => [
      ...sides.map((s) => [...s.quarters.map((m) => m.id), s.semi?.id]),
      finals.map((m) => m.id),
    ]);
  const small = [
    match(1, "Final", 2),
    match(2, "Semi", 1),
    match(3, "Final", 1),
    match(4, "Semi", 2),
  ];
  assert.deepEqual(ids(small), [[[2], [4], [3, 1]]]);
  // the orders of a real tourney: the second block starts at 8
  const big = [
    ...[4, 2, 3, 1].map((i) => match(i, "Quarter", i)),
    ...[9, 1, 8, 2].map((i) => match(10 + i, "Semi", i)),
    ...[2, 9, 1, 8].map((i) => match(20 + i, "Final", i)),
  ];
  assert.deepEqual(ids(big), [
    [[1, 2, 11], [3, 4, 12], [21, 22]],
    [[18], [19], [28, 29]],
  ]);
  assert.deepEqual(ids([match(1, "Final", 3)]), [[[1]]]);
});

test("gives each final place once it is won", () => {
  const getPlaces = (type, matches, game = 1, now = "2027-01-03") =>
    getFinalRanks(
      {
        tourney: {
          endTime: "2027-01-03T18:00:00",
          phases: [{ squads: [{ id: 1, type, matches }] }],
          ranks: [1, 2, 3, 4].map((v) => ({ order: v, value: v, squadId: 1 })),
        },
        scores: {
          scoreSquads: [
            {
              squadId: 1,
              scores: [1, 2, 3, 4].map((positionId) => ({ positionId, game })),
            },
          ],
        },
      },
      dayjs(now),
    ).map((r) => r.positionId);
  const final = (order, others) => ({
    ...match(order, "Final", order, !!others),
    time: `2027-01-03T1${order}:00:00`,
    positionIdA: order * 10,
    positionIdB: order * 10 + 1,
    scoreA: 0,
    scoreB: 0,
    ...others,
  });
  const none = undefined;

  assert.deepEqual(
    getPlaces("Bracket", [final(2, { scoreB: 3 }), final(1)]),
    [none, none, 21, 20],
  );
  assert.deepEqual(
    getPlaces("Bracket", [final(1, { winnerB: true })]).slice(0, 2),
    [11, 10],
  );
  // no winner: the order of the server
  assert.equal(getPlaces("Bracket", [final(1, {})])[0], 1);
  // a group: all its matches, unless the tourney is over
  const matches = [final(1, {}), final(2)];
  assert.equal(getPlaces("Ranking", matches)[0], none);
  assert.equal(getPlaces("Ranking", matches.slice(0, 1))[0], 1);
  assert.equal(getPlaces("Ranking", matches, 1, "2027-01-05")[0], 1);
  assert.equal(getPlaces("Ranking", matches, 0, "2027-01-05")[0], none);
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
  // zero is only a result when fewer is better
  const zero = { shutOut: 0, loss: 0, ranks: { shutOut: { rank: 0 }, loss: { rank: 0 } } };
  assert.equal(getStat(zero, "shutOut").rank, "");
  assert.equal(getStat(zero, "loss").rank, "🥇 1er");
  // no match played yet
  const none = getStat({ game: 0, win: 0 }, "win");
  assert.deepEqual([none.ratio, none.rank], ["", ""]);
});

test("compares both teams before a match", () => {
  const score = (teamId, rank, game) => ({ teamId, rank, game });
  const ranking = (game) => ({
    tourney: {
      phases: [
        {
          squads: [
            { id: 1, name: "Poule A", type: "Ranking" },
            { id: 2, name: "Finale", type: "Bracket" },
          ],
        },
      ],
    },
    scores: {
      scoreSquads: [
        { squadId: 1, scores: [score(7, 1, game), score(8, 2, game)] },
        { squadId: 2, scores: [score(7, 2, game), score(8, 1, game)] },
      ],
      scoreTeams: {
        7: { game, win: 2, neutral: 0, loss: 1 },
        8: { game, win: 1, neutral: 1, loss: 1 },
      },
    },
  });
  const final = { squadId: 2, positionIdA: 7, positionIdB: 8 };
  const getTeam = (id) => ({ id, name: "", logos: [] });
  const estimate = { scoreA: 3, scoreB: 2 };
  assert.deepEqual(getComparison(ranking(3), { ...final, estimate }, getTeam), [
    ["1er · Poule A", "Classement", "2e · Poule A"],
    ["2", "Victoires", "1"],
    ["0", "Matchs nuls", "1"],
    ["1", "Défaites", "1"],
    ["3", "Pronostic", "2"],
  ]);
  // nothing played yet, then a team not known yet
  assert.deepEqual(getComparison(ranking(0), final, getTeam), []);
  assert.deepEqual(getComparison(ranking(3), final, () => ({ name: "-" })), []);
});
