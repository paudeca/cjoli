import assert from "node:assert/strict";
import { test } from "node:test";
import dayjs from "dayjs";
import {
  getCurrentPhase,
  getDays,
  getDefaultDay,
  getDisplayScore,
  getEventLabel,
  getLastMatch,
  getLateResults,
  getPodium,
  getShareText,
  getTeamDays,
  getTeamMatches,
  getUpcomingMatches,
  getWinnerNote,
  isLiveMatch,
  isMatchDay,
  isTeamMatch,
  splitDone,
} from "./matches.ts";

const phase = {
  squads: [
    {
      matches: [
        { id: 1, time: "2026-05-10T09:00:00", location: "B" },
        { id: 2, time: "2026-05-10T09:00:00", location: "A" },
        { id: 3, time: "2026-05-11T09:00:00" },
      ],
    },
  ],
  events: [
    { id: 1, eventType: "Info", name: "Photo", time: "2026-05-09T18:00:00" },
    {
      id: 2,
      eventType: "Friendly",
      time: "2026-05-10T08:00:00",
      positionIds: [10, 11],
      datas: '{"scoreA":"10","scoreB":"8","done":true}',
    },
  ],
};

test("groups by day, sorted by time then rink", () => {
  const days = getDays(phase);
  assert.deepEqual([...days.keys()], ["2026-05-09", "2026-05-10", "2026-05-11"]);
  assert.deepEqual(
    days.get("2026-05-10").map((item) => item.key),
    ["event-2", "match-2", "match-1"],
  );
});

test("shows a friendly game as a match", () => {
  const { match } = getDays(phase).get("2026-05-10")[0];
  assert.deepEqual(
    [match.done, match.scoreA, match.scoreB, match.positionIdB],
    [true, 10, 8, 11],
  );
});

test("opens today, else the first day with a match", () => {
  const days = getDays(phase);
  assert.equal(getDefaultDay(days, "2026-05-11"), "2026-05-11");
  assert.equal(getDefaultDay(days, "2027-01-01"), "2026-05-10");
  assert.equal(getDefaultDay(new Map()), undefined);
});

test("counts the goals of a live match only", () => {
  const goal = (team) => ({ type: "Goal", team });
  const match = {
    done: false,
    scoreA: 0,
    scoreB: 0,
    matchEvents: [{ type: "Start" }, goal("A"), goal("B"), goal("A")],
  };
  assert.equal(isLiveMatch(match), true);
  const live = getDisplayScore(match);
  assert.deepEqual([live.scoreA, live.scoreB], [2, 1]);
  const done = { ...match, done: true, scoreA: 5 };
  assert.equal(isLiveMatch(done), false);
  assert.equal(getDisplayScore(done).scoreA, 5);
  assert.equal(isLiveMatch({ done: false, matchEvents: [] }), false);
});

test("shares the score, or the time before the match", () => {
  const match = {
    time: "2026-05-10T09:05:00",
    positionIdA: 1,
    positionIdB: 2,
    scoreA: 0,
    scoreB: 0,
  };
  const share = (values) =>
    getShareText({ ...match, ...values }, (id) => ({
      name: id == 1 ? "Reims" : "Lions",
      logos: [],
    }));
  assert.equal(share({}), "Reims - Lions, le 10/05 à 09:05");
  assert.equal(
    share({ matchEvents: [{ type: "Goal", team: "B" }] }),
    "En cours : Reims 0 - 1 Lions",
  );
  assert.equal(share({ done: true, scoreA: 2 }), "Reims 2 - 0 Lions");
});

test("opens the phase being played", () => {
  const match = (time, values) => ({ time: `2026-05-${time}:00`, ...values });
  const tourney = (first, last) => ({
    phases: [
      { id: 1, squads: [{ matches: [first] }] },
      { id: 2, squads: [{ matches: [last] }] },
    ],
  });
  const getId = (first, last) =>
    getCurrentPhase(tourney(first, last), dayjs("2026-05-10T12:00")).id;
  const done = { done: true };
  assert.equal(getId(match("10T14:00"), match("11T09:00")), 1);
  assert.equal(getId(match("10T09:00", done), match("10T13:00")), 2);
  assert.equal(getId(match("10T09:00"), match("10T13:00")), 2, "never scored");
  const live = { matchEvents: [{ type: "Start" }] };
  assert.equal(getId(match("10T10:00", live), match("10T13:00")), 1);
  assert.equal(getId(match("09T09:00", done), match("09T10:00", done)), 2);
  assert.equal(getCurrentPhase({ phases: [] }), undefined);
});

test("hides the finished matches during the day only", () => {
  const match = (hour, done) => ({
    type: "match",
    time: `2026-05-10T${hour}:00:00`,
    match: { done },
  });
  const event = (hour) => ({ type: "event", time: `2026-05-10T${hour}:00:00` });
  const items = [
    event("08"),
    match("09", true),
    match("10", false),
    match("11", true),
    event("12"),
    match("13", false),
  ];
  const day = "2026-05-10";
  const split = splitDone(day, items, day);
  assert.equal(split.count, 2);
  assert.deepEqual(split.visible, [items[2], items[4], items[5]]);
  assert.deepEqual(splitDone(day, items, "2026-05-11").visible, items);
  const finished = [match("09", true)];
  assert.deepEqual(splitDone(day, finished, day), {
    count: 0,
    visible: finished,
  });
});

test("tells who wins when the score does not", () => {
  const note = (values) =>
    getWinnerNote(
      { positionIdA: 1, positionIdB: 2, scoreA: 2, scoreB: 2, done: true, ...values },
      (id) => ({ name: id == 1 ? "Reims" : "Lions", logos: [] }),
    );
  assert.equal(note({ winnerB: true }), "Victoire aux tirs au but : Lions");
  assert.equal(note({ forfeitA: true }), "Forfait : Reims");
  assert.equal(note({}), undefined);
  assert.equal(note({ scoreA: 3 }), undefined);
});

test("labels the events and reads the podium", () => {
  assert.equal(getEventLabel({ eventType: "Resurfacing" }), "🚛 Surfaçage");
  assert.equal(getEventLabel({ eventType: "Lunch", name: "" }), "Repas");
  assert.equal(getEventLabel({ eventType: "Info", name: "Photo" }), "Photo");
  const datas = '{"first":4,"done":true}';
  assert.equal(getPodium({ eventType: "Competition", datas }).first, 4);
  assert.deepEqual(getPodium({ eventType: "Info", datas }), {});
});

test("is a match day when a phase has something planned", () => {
  const tourney = { phases: [{ squads: [], events: [] }, phase] };
  assert.equal(isMatchDay(tourney, "2026-05-10"), true);
  assert.equal(isMatchDay(tourney, "2026-05-12"), false);
});

// my team is on position 10
const getTeam = (positionId) => ({ name: "", logos: [], isMine: positionId == 10 });

test("keeps the matches of my team, friendly ones too", () => {
  const days = getTeamDays(getDays(phase), getTeam);
  assert.deepEqual([...days.keys()], ["2026-05-10"]);
  assert.deepEqual(
    days.get("2026-05-10").map((item) => item.key),
    ["event-2"],
  );
});

test("finds the next match of my team", () => {
  const match = (id, time, positionIdB, done = false) => ({
    id,
    time: `2026-05-${time}:00`,
    positionIdA: 11,
    positionIdB,
    done,
  });
  // the phases are not sorted by time
  const tourney = {
    phases: [
      { squads: [{ matches: [match(4, "11T09:00", 10)] }], events: [] },
      {
        squads: [
          {
            matches: [
              match(1, "10T09:00", 10, true),
              match(2, "10T10:00", 10),
              match(3, "10T11:00", 12),
            ],
          },
        ],
        events: [],
      },
    ],
  };
  const getNextId = (now) =>
    getUpcomingMatches(tourney, dayjs(now)).find((m) => isTeamMatch(m, getTeam))
      ?.id;
  assert.equal(getNextId("2026-05-10T08:00"), 2);
  assert.equal(getNextId("2026-05-10T10:30"), 2, "started, not scored yet");
  assert.equal(getNextId("2026-05-10T11:30"), 4, "score never entered");
  assert.equal(getNextId("2026-05-12T09:00"), undefined);
  assert.equal(getLastMatch(tourney, getTeam).id, 1);
  assert.equal(getLastMatch({ phases: [] }, getTeam), undefined);
  // the id of a team is the one of its position here
  const getIds = (teamId) =>
    getTeamMatches(tourney, teamId, (id) => ({ id })).map((m) => m.id);
  assert.deepEqual(getIds(10), [1, 2, 4]);
  assert.deepEqual(getIds(99), []);
});

test("finds the results still expected", () => {
  const now = dayjs("2027-01-02T12:00:00");
  const match = (id, time, values) => ({
    id,
    time: `2027-01-02T${time}:00`,
    teamIdA: 1,
    teamIdB: 2,
    ...values,
  });
  const event = (id, eventType, datas) => ({
    id,
    eventType,
    time: "2027-01-02T10:00:00",
    positionIds: [1, 2],
    datas,
  });
  const matches = [
    match(1, "11:00"),
    match(2, "11:30"),
    match(3, "11:55"),
    match(4, "09:00", { done: true }),
    match(5, "09:00", { teamIdB: 0 }),
  ];
  const events = [
    event(1, "Friendly"),
    event(2, "Competition", '{"done":true}'),
    event(3, "Lunch"),
  ];
  const tourney = { matchDuration: 20, phases: [{ squads: [{ matches }], events }] };
  const getIds = (tourney, canScore, day = now) => {
    const late = getLateResults(tourney, canScore, day);
    return [late.matches.map((m) => m.id), late.events.map((e) => e.id)];
  };
  assert.deepEqual(getIds(tourney, true), [[5, 1, 2], [1]]);
  // Tournify has 20 minutes more, and needs both teams
  const tournify = { ...tourney, tournify: "url" };
  assert.deepEqual(getIds(tournify, true), [[1], [1]]);
  assert.deepEqual(getIds(tournify, false), [[], [1]]);
  assert.deepEqual(getIds(tournify, true, now.add(1, "month")), [[], []]);
});

test("puts the matches with two different scores first", () => {
  const time = "2027-01-02T10:00:00";
  const entry = { scoreA: 1, scoreB: 0 };
  const matches = [
    { id: 1, time },
    { id: 2, time, scoreEntries: [entry] },
    // final soon, without anybody
    { id: 3, time, scoreEntries: [entry], scoreValidationTime: time },
    { id: 4, time, scoreEntries: [entry, { ...entry, scoreB: 1 }] },
  ];
  const tourney = { phases: [{ squads: [{ matches }], events: [] }] };
  const late = getLateResults(tourney, true, dayjs("2027-01-02T12:00:00"));
  assert.deepEqual(
    late.matches.map((m) => m.id),
    [4, 1, 2],
  );
});
