import assert from "node:assert/strict";
import { test } from "node:test";
import { chooseTeam, getMyTeamId, parseTeamIds } from "./myTeams.ts";

const WASQUEHAL = 6;
const CROSSES = 108;

test("keeps the team of the other tourneys", () => {
  const ids = chooseTeam([WASQUEHAL], [CROSSES, 60], CROSSES);
  assert.equal(getMyTeamId(ids, [CROSSES, 60]), CROSSES);
  assert.equal(getMyTeamId(ids, [WASQUEHAL, 60]), WASQUEHAL);
  assert.equal(getMyTeamId(ids, [60]), undefined);
});

test("follows the last chosen team when both are there", () => {
  const teams = [WASQUEHAL, CROSSES];
  const ids = chooseTeam([CROSSES, WASQUEHAL], teams, WASQUEHAL);
  assert.deepEqual(ids, [WASQUEHAL, CROSSES]);
  assert.equal(getMyTeamId(ids, teams), WASQUEHAL);
});

test("stops following the teams of the tourney only", () => {
  const ids = [CROSSES, WASQUEHAL, 60];
  assert.deepEqual(chooseTeam(ids, [CROSSES, WASQUEHAL]), [60]);
});

test("ignores a damaged file", () => {
  assert.deepEqual(parseTeamIds("[6,108]"), [6, 108]);
  assert.deepEqual(parseTeamIds("[6,"), []);
  assert.deepEqual(parseTeamIds('{"id":6}'), []);
  assert.deepEqual(parseTeamIds('[6,"x",null]'), [6]);
});
