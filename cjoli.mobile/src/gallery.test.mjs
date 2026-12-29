import assert from "node:assert/strict";
import { test } from "node:test";
import { getNextPage, getPhotos } from "./gallery.ts";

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
