import assert from "node:assert/strict";
import { test } from "node:test";
import {
  chooseTeam,
  getMyTeamId,
  getTopics,
  parseTeamIds,
  parseTopics,
} from "./myTeams.ts";

const WASQUEHAL = 6;
const CROSSES = 108;

test("keeps the team of the other tourneys", () => {
  const ids = chooseTeam([WASQUEHAL], [CROSSES, 60], CROSSES);
  assert.equal(getMyTeamId(ids, [CROSSES, 60]), CROSSES);
  assert.equal(getMyTeamId(ids, [WASQUEHAL, 60]), WASQUEHAL);
  assert.equal(getMyTeamId(ids, [60]), undefined);
});

test("replaces the followed teams of the tourney", () => {
  const teams = [WASQUEHAL, CROSSES];
  const ids = chooseTeam([CROSSES, WASQUEHAL, 60], teams, WASQUEHAL);
  assert.deepEqual(ids, [WASQUEHAL, 60]);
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

test("the notifications of the language, French keeps the first names", () => {
  assert.deepEqual(getTopics([6, 108], "fr"), ["team-6", "team-108"]);
  assert.deepEqual(getTopics([6], "nl"), ["team-6-nl"]);
  assert.deepEqual(parseTopics(""), []);
  assert.deepEqual(parseTopics("team-6\nteam-6-nl"), ["team-6", "team-6-nl"]);
});
