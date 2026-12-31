import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getLastTourney,
  getPresenceChanges,
  getUnknownNumbers,
  parseDate,
  readList,
} from "./roster.ts";

const player = (id, number, others) => ({
  id,
  playerId: id,
  name: `P${id}`,
  number,
  isAbsent: false,
  ...others,
});

test("reads a pasted list, without the known players and numbers", () => {
  const { added, known, ignored } = readList(
    "7 Martin\r\n\n#12 - Petit\n9 Other\n30 p1\n7 Twice\nCoach\n15\n1000 Big\n4 Free",
    [player(1, 9), player(2, 4, { endDate: "2026-08-31" })],
  );
  assert.deepEqual(
    added.map((p) => [p.id, p.number, p.name]),
    [
      [0, 7, "Martin"],
      [0, 12, "Petit"],
      [0, 4, "Free"],
    ],
  );
  assert.equal(known, 3);
  assert.deepEqual(ignored, ["Coach", "15", "1000 Big"]);
});

test("reads a date, the day first", () => {
  assert.equal(parseDate("31/12/2027"), "2027-12-31");
  assert.equal(parseDate("1.2.2027"), "2027-02-01");
  assert.equal(parseDate("31122027"), "2027-12-31");
  assert.equal(parseDate("31/02/2027"), undefined);
  assert.equal(parseDate("12/31/2027"), undefined);
  assert.equal(parseDate(""), undefined);
});

test("changes only the players who differ from the last tourney", () => {
  const history = [
    { startTime: "2026-10-01T08:00:00", absents: [3] },
    { startTime: "2026-11-01T08:00:00", absents: [1, 2] },
    { startTime: "2027-01-02T08:00:00", absents: [] },
  ];
  const last = getLastTourney(history, { startTime: "2027-01-02T08:00:00" });
  assert.equal(last, history[1]);
  const players = [
    player(1, 1),
    player(2, 2, { isAbsent: true }),
    player(3, 3, { isAbsent: true }),
  ];
  const toList = (list) => list.map((p) => [p.id, p.isAbsent]);
  assert.deepEqual(toList(getPresenceChanges(players, last)), [
    [1, true],
    [3, false],
  ]);
  assert.deepEqual(toList(getPresenceChanges(players)), [
    [2, false],
    [3, false],
  ]);
  assert.equal(getLastTourney([], { startTime: "2027-01-02" }), undefined);
});

test("finds the numbers without a present player", () => {
  const goal = (team, number) => ({ type: "Goal", team, player: number });
  const getTeam = (positionId) => ({ id: positionId, name: "" });
  const match = {
    id: 1,
    positionIdA: 1,
    positionIdB: 2,
    time: "2027-01-02T09:00:00",
    matchEvents: [goal("A", 7), goal("A", 8), goal("A", 18), goal("B", 5)],
  };
  const tourney = {
    startTime: "2027-01-02T08:00:00",
    teams: [
      { id: 1, roster: [player(1, 7), player(2, 8, { isAbsent: true })] },
      { id: 2, roster: [] },
    ],
    phases: [{ squads: [{ id: 1, matches: [match] }], events: [] }],
  };
  const find = (teamId) =>
    getUnknownNumbers(tourney, teamId, getTeam)
      .map(({ stats, absent }) => [stats.number, absent?.id])
      .sort((a, b) => a[0] - b[0]);
  assert.deepEqual(find(1), [
    [8, 2],
    [18, undefined],
  ]);
  // no player entered for this team
  assert.deepEqual(find(2), []);
});
