import assert from "node:assert/strict";
import { test } from "node:test";
import dayjs from "dayjs";
import {
  countToFill,
  getOpenDays,
  getOpinions,
  getPlayers,
  getReminders,
  getRobotText,
} from "./forecasts.ts";

const now = dayjs("2027-01-01T20:00:00");
const match = (id, time, values) => ({
  id,
  time,
  done: false,
  positionIdA: 1,
  positionIdB: 2,
  ...values,
});
const ranking = {
  tourney: {
    id: 1,
    teams: [{ id: 10 }, { id: 20 }],
    phases: [
      {
        squads: [
          {
            positions: [
              { id: 1, teamId: 10 },
              { id: 2, teamId: 20 },
              { id: 3, teamId: 0 },
            ],
            matches: [
              match(4, "2027-01-03T09:00:00"),
              match(3, "2027-01-02T09:00:00"),
              match(1, "2027-01-01T10:00:00"),
              match(2, "2027-01-02T08:00:00"),
              // a final without its teams
              match(5, "2027-01-03T15:00:00", { positionIdB: 3 }),
              match(6, "2027-01-02T10:00:00", { done: true }),
            ],
          },
        ],
      },
    ],
  },
  scores: {
    bet: {
      scores: [
        { userId: 7, score: 20, perfect: 1 },
        { userId: 0, score: 15, perfect: 1 },
        { userId: 8, score: 10, perfect: 0 },
        { userId: 9, score: 10, perfect: 0 },
      ],
      users: [
        { id: 7, login: "marie", configs: [{ tourneyId: 1, favoriteTeamId: 10 }] },
        { id: 8, login: "paul" },
        { id: 9, login: "lea" },
      ],
    },
  },
};
const forecast = (matchId) => ({ matchId, scoreA: 1, scoreB: 0 });

test("the matches to guess: neither started, nor finished, nor without teams", () => {
  const days = getOpenDays(ranking, now);
  assert.deepEqual(
    days.map(([day, matches]) => [day, matches.map((m) => m.id)]),
    [
      ["2027-01-02", [2, 3]],
      ["2027-01-03", [4]],
    ],
  );
  assert.equal(countToFill(days, [forecast(2)]), 2);
});

test("a reminder one hour before the first match, only when a forecast is missing", () => {
  const get = (...args) =>
    getReminders(ranking, ...args).map(({ day, date, count }) => [
      day,
      dayjs(date).format("DD HH:mm"),
      count,
    ]);
  assert.deepEqual(get([forecast(2)], now), [
    ["2027-01-02", "02 07:00", 1],
    ["2027-01-03", "03 08:00", 1],
  ]);
  assert.deepEqual(get([forecast(2), forecast(3), forecast(4)], now), []);
  // too late for the first day
  assert.deepEqual(get([], dayjs("2027-01-02T07:30:00")), [
    ["2027-01-03", "03 08:00", 1],
  ]);
  // the first match is over, the reminder would come in the middle of the day
  assert.deepEqual(get([], dayjs("2027-01-02T08:30:00")).length, 1);
});

test("the robot is in the ranking without a rank", () => {
  assert.deepEqual(
    getPlayers(ranking).map(({ login, rank, teamId }) => [login, rank, teamId]),
    [
      ["marie", 1, 10],
      ["Le robot", 0, undefined],
      ["paul", 2, undefined],
      ["lea", 2, undefined],
    ],
  );
});

test("my points compared with the robot", () => {
  const players = getPlayers(ranking);
  const get = (score) => getRobotText(players, { score });
  assert.equal(get(20), "5 points d'avance sur le robot");
  assert.equal(get(14), "1 point de retard sur le robot");
  assert.equal(get(15), "À égalité avec le robot");
  assert.equal(getRobotText([players[0]], players[0]), undefined);
});

test("the opinion of the players", () => {
  const scores = [[2, 1], [3, 0], [0, 1]].map(([scoreA, scoreB]) => ({
    scoreA,
    scoreB,
  }));
  assert.deepEqual(getOpinions(scores, "Rouen", "Lyon"), [
    "67 % voyaient Rouen gagner",
    "33 % voyaient Lyon gagner",
  ]);
  assert.deepEqual(getOpinions([], "Rouen", "Lyon"), []);
});
