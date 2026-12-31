import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getEventDetails,
  getEventTeam,
  getEventTitle,
  getHistoryStats,
  getPlayerMatches,
  getScorers,
  getSeasonStats,
  getSheetLoss,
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
  const phases = [{ squads: [{ matches }], events: [] }];
  assert.deepEqual(
    getPlayerStats({ ...tourney, phases }, 1, getTeam).map((p) =>
      [p.number, p.name, p.goals, p.assists, p.points, p.penalties].join("|"),
    ),
    ["9|Dupont|1|1|2|0", "22||1|0|1|0", "7|Tourney|0|1|1|1", "0|Gardien|0|0|0|0"],
  );
  assert.deepEqual(getPlayerStats({ ...tourney, phases: [] }, 2, getTeam), []);
});

test("follows a player from one tourney to another", () => {
  const goal = (n) => ({ type: "Goal", team: "A", player: n });
  const [roster] = [tourney.teams[0].roster.map((p, i) => ({ ...p, id: i + 1, playerId: i + 11 }))];
  const history = (season, others) => ({ season, startTime: "2026-01-01T08:00:00", numbers: {}, absents: [], events: [], ...others });
  const all = [
    history("2025/2026", { events: [goal(7), goal(3)] }),
    // the 12 for this tourney, the 7 is somebody else
    history("2026/2027", { numbers: { 2: 12 }, players: "7 Guest", events: [goal(12), goal(7)] }),
    history("2026/2027", { absents: [2], events: [goal(7)] }),
  ];
  const usual = getHistoryStats(roster, all).find((p) => p.playerId == 12);
  assert.deepEqual([usual.number, usual.name, usual.goals], [7, "Usual", 2]);
  assert.deepEqual(
    getSeasonStats(roster, all, 12).map((s) => [s.season, s.goals]),
    [["2026/2027", 1], ["2025/2026", 1]],
  );
});

test("ranks the scorers of all the teams, and gives their matches", () => {
  const goal = (team, player, assist1) => ({ type: "Goal", team, player, assist1 });
  const matches = [
    { ...match, id: 1, time: "2027-01-02T10:00:00", matchEvents: [goal("A", 9, 7), goal("B", 9), goal("B", 4)] },
    { ...match, id: 2, time: "2027-01-02T11:00:00", matchEvents: [goal("A", 9), goal("B", 4)] },
  ];
  const played = { ...tourney, phases: [{ squads: [{ matches }], events: [] }] };
  const list = (key) =>
    getScorers(played, getTeam, key).map((p) => [p.rank, p.teamId, p.number, p[key]]);
  assert.deepEqual(list("goals"), [[1, 2, 4, 2], [1, 1, 9, 2], [3, 2, 9, 1]]);
  // public page: no name of a child
  assert.ok(getScorers(played, getTeam, "goals").every((p) => p.name == ""));
  assert.deepEqual(list("assists"), [[1, 1, 7, 1]]);
  assert.deepEqual(
    getPlayerMatches(played, 1, getTeam, { number: 9 }).map((m) => [m.match.id, m.stats.goals]),
    [[1, 1], [2, 1]],
  );
});

test("tells what is lost with the sheet", () => {
  const matchEvents = ["Start", "Goal", "Goal", "Penalty"].map((type) => ({ type }));
  const done = { done: true, scoreA: 2, scoreB: 0, matchEvents };
  assert.equal(
    getSheetLoss(done, false),
    "Vous allez perdre : score 2 - 0, 2 buts, 1 pénalité. C'est définitif.",
  );
  assert.match(getSheetLoss(done, true), /Tournify/);
  // started by mistake
  assert.equal(
    getSheetLoss({ done: false, matchEvents: [{ type: "Start" }] }, true),
    "Le match sera de nouveau à venir.",
  );
});
