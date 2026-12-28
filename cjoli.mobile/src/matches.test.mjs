import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getDays,
  getDefaultDay,
  getDisplayScore,
  getEventLabel,
  getPodium,
  isLiveMatch,
  isMatchDay,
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
