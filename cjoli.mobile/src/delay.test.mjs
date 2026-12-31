import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatTime,
  getLocations,
  getNextMatches,
  parseTime,
} from "./delay.ts";

test("finds the next matches of the same day and rink", () => {
  const create = (id, time, location = "A", done = false) => ({
    id,
    time,
    location,
    done,
  });
  const matches = [
    create(1, "2027-01-02T09:30:00"),
    create(2, "2027-01-02T10:00:00"),
    create(3, "2027-01-02T10:30:00"),
    create(4, "2027-01-02T10:30:00", "B"),
    create(5, "2027-01-02T11:00:00", "A", true),
    create(6, "2027-01-03T09:00:00"),
    create(7, "2027-01-02T11:30:00"),
    create(8, "2027-01-02T11:30:00", null),
  ];
  const tourney = { phases: [{ squads: [{ matches }] }] };
  const ids = getNextMatches(tourney, matches[1]).map(({ id }) => id);
  assert.deepEqual(ids, [3, 7]);
  assert.deepEqual(getLocations(tourney), ["A", "B"]);
});

test("reads a typed time", () => {
  assert.equal(parseTime("9:30"), 570);
  assert.equal(parseTime("09h30"), 570);
  assert.equal(parseTime("930"), 570);
  assert.equal(parseTime("1040"), 640);
  for (const text of ["", "9", "24:00", "10:60", "10:4", "abc"]) {
    assert.equal(parseTime(text), undefined);
  }
  assert.equal(formatTime(570), "09:30");
});
