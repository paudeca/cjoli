import assert from "node:assert/strict";
import { test } from "node:test";
import dayjs from "dayjs";
import "dayjs/locale/fr.js";
import { getDays, getNextPage, getPhotos } from "./gallery.ts";

dayjs.locale("fr");

test("loads the pages until the last photo", () => {
  assert.equal(getNextPage({ page: 0, pageSize: 12, total: 13 }), 1);
  assert.equal(getNextPage({ page: 1, pageSize: 12, total: 24 }), undefined);
  assert.equal(getNextPage({ page: 0, pageSize: 12, total: 0 }), undefined);
});

test("shows once a photo moved to the next page", () => {
  const page = (...ids) => ({ messages: ids.map((id) => ({ id })) });
  assert.deepEqual(
    getPhotos([page(3, 2), page(2, 1)]).map((m) => m.id),
    [3, 2, 1],
  );
});

test("groups the photos by day, two by row", () => {
  const photo = (id, time) => ({ id, time });
  const days = getDays([
    photo(4, "2027-01-03T10:00:00"),
    photo(3, "2027-01-02T18:00:00"),
    photo(2, "2027-01-02T12:00:00"),
    photo(1, "2027-01-02T08:00:00"),
  ]);
  assert.deepEqual(
    days.map((day) => [day.title, day.data.map((row) => row.map((p) => p.id))]),
    [
      ["Dimanche 3 janvier 2027", [[4]]],
      ["Samedi 2 janvier 2027", [[3, 2], [1]]],
    ],
  );
});
