import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getEventDetails,
  getEventTeam,
  getEventTitle,
  getPlayerName,
  getPlayerStats,
  getTimeline,
} from "./matchSheet.ts";

const player = (number, name, others) => ({ number, name, isAbsent: false, ...others });
const tourney = {
  startTime: "2027-01-02T08:00:00",
  teams: [
    {
      id: 1,
      datas: { players: "9 Dupont\n#0 - Gardien" },
      roster: [
        player(9, "Permanent"),
        player(7, "Usual"),
        player(3, "Tourney", { tourneyNumber: 7 }),
        player(5, "Absent", { isAbsent: true }),
        player(6, "Left", { endDate: "2026-12-31" }),
      ],
    },
    { id: 2 },
  ],
};
const match = { positionIdA: 10, positionIdB: 20 };
const getTeam = (positionId) =>
  positionId == 10 ? { id: 1, name: "Lions" } : { id: 2, name: "Ours" };

test("finds who wears a number", () => {
  const names = [9, 0, 7, 3, 5, 6].map((n) => getPlayerName(tourney, 1, n));
  assert.deepEqual(names, [
    "Dupont",
    "Gardien",
    "Tourney",
    undefined,
    undefined,
    undefined,
  ]);
  assert.equal(getPlayerName(tourney, undefined, 9), undefined);
});

test("describes a goal, a penalty and the start", () => {
  const goal = { type: "Goal", team: "A", player: 9, assist1: 0, assist2: 44 };
  assert.equal(getEventTitle(goal), "But");
  assert.equal(
    getEventDetails(tourney, match, goal, getTeam),
    "#9 Dupont · Passes #0 Gardien, #44",
  );
  // the server gives null for the empty fields
  const penalty = { type: "Penalty", team: "B", player: null, text: "Obstruction" };
  assert.equal(getEventTeam(match, penalty, getTeam), "Ours");
  assert.equal(getEventDetails(tourney, match, penalty, getTeam), "Obstruction");
  assert.equal(getEventTitle({ type: "Start" }), "Début du match");
  assert.equal(getEventDetails(tourney, match, { type: "Start" }, getTeam), "");
});

test("gives the score after each goal, the last event first when live", () => {
  const matchEvents = [
    { id: 1, type: "Start" },
    { id: 2, type: "Goal", team: "B" },
    { id: 3, type: "Goal", team: "A" },
  ];
  const timeline = (values) =>
    getTimeline({ matchEvents, ...values }).map((l) => [l.event.id, l.score]);
  assert.deepEqual(timeline({}), [[3, "1 – 1"], [2, "0 – 1"], [1, undefined]]);
  assert.deepEqual(timeline({ done: true, scoreA: 1, scoreB: 1 }), [
    [1, undefined],
    [2, "0 – 1"],
    [3, "1 – 1"],
  ]);
  // a goal is missing in the sheet
  assert.equal(timeline({ done: true, scoreA: 2, scoreB: 1 })[1][1], undefined);
  assert.deepEqual(getTimeline({}), []);
});

test("adds the goals of the players of a team", () => {
  const goal = (team, player, assist1) => ({ type: "Goal", team, player, assist1 });
  const matches = [
    { ...match, matchEvents: [goal("A", 9, 7), goal("B", 9), goal("A", null)] },
    {
      positionIdA: 20,
      positionIdB: 10,
      matchEvents: [goal("B", 22, 9), { type: "Penalty", team: "B", player: 7 }],
    },
  ];
  const phases = [{ squads: [{ matches }] }];
  assert.deepEqual(
    getPlayerStats({ ...tourney, phases }, 1, getTeam).map((p) =>
      [p.number, p.name, p.goals, p.assists, p.points, p.penalties].join("|"),
    ),
    ["9|Dupont|1|1|2|0", "22||1|0|1|0", "7|Tourney|0|1|1|1", "0|Gardien|0|0|0|0"],
  );
  assert.deepEqual(getPlayerStats({ ...tourney, phases: [] }, 2, getTeam), []);
});
