import assert from "node:assert/strict";
import { test } from "node:test";
import dayjs from "dayjs";
import { getCategories, groupTourneys } from "./tourneys.ts";

const tourney = (uid, startTime, endTime) => ({ uid, startTime, endTime });

test("groups the tourneys, the closest first", () => {
  const groups = groupTourneys(
    [
      tourney("old", "2025-01-01T08:00:00", "2025-01-02T18:00:00"),
      tourney("far", "2027-01-01T08:00:00", "2027-01-02T18:00:00"),
      tourney("live", "2026-05-09T08:00:00", "2026-05-10T18:00:00"),
      tourney("recent", "2026-04-01T08:00:00", "2026-04-02T18:00:00"),
      tourney("next", "2026-06-01T08:00:00", "2026-06-02T18:00:00"),
    ],
    dayjs("2026-05-10T10:00:00"),
  );
  assert.deepEqual(
    groups.map((g) => [g.type, g.data.map((t) => t.uid)]),
    [
      ["live", ["live"]],
      ["coming", ["next", "far"]],
      ["past", ["recent", "old"]],
    ],
  );
});

test("lists each category once, the youngest first", () => {
  const categories = ["U11", "U9", undefined, "U11", ""];
  assert.deepEqual(
    getCategories(categories.map((category) => ({ category }))),
    ["U9", "U11"],
  );
});

test("hides the empty groups", () => {
  assert.deepEqual(groupTourneys([]), []);
});
