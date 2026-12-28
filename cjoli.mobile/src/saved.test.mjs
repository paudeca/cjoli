import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSaved, toSaved } from "./saved.ts";

test("reads back what was saved, with its date", () => {
  const data = [{ name: "Besançon", score: null }];
  assert.deepEqual(parseSaved(toSaved(JSON.stringify(data), 123)), {
    updatedAt: 123,
    data,
  });
});

test("ignores a missing or damaged file", () => {
  const text = toSaved('[{"id":1}]', 123);
  assert.equal(parseSaved(undefined), undefined);
  assert.equal(parseSaved(""), undefined);
  assert.equal(parseSaved(text.slice(0, -5)), undefined);
  assert.equal(parseSaved("null"), undefined);
  assert.equal(parseSaved('{"updatedAt":123}'), undefined);
});
