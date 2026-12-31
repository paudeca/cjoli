import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockGet, mockPost } from "../../__tests__/testUtils";
import { Match, Rank, Ranking, Score, Squad } from "../../models";
import * as cjoliService from "../../services/cjoliService";
import { setTries } from "../../services/triedScores";
import { getPlace } from "../rank/places";
import {
  getMoves,
  getTeamPath,
  hasEstimates,
  toSimulatedRanking,
} from "../rank/simulation";

const group = {
  id: 1,
  order: 1,
  type: "Ranking",
  positions: [
    { id: 1, teamId: 101 },
    { id: 2, teamId: 102 },
  ],
  matches: [
    { id: 1, positionIdA: 1, positionIdB: 2, done: true, scoreA: 2 },
    { id: 2, positionIdA: 2, positionIdB: 1, done: true, scoreA: 1 },
  ],
} as unknown as Squad;

const bracket = {
  id: 2,
  order: 2,
  type: "Bracket",
  positions: [
    { id: 3, teamId: 101 },
    { id: 4, teamId: 102 },
  ],
  matches: [
    {
      id: 3,
      matchType: "Final",
      matchOrder: 1,
      positionIdA: 3,
      positionIdB: 4,
      done: false,
      estimate: { scoreA: 1, scoreB: 3 },
    } as unknown as Match,
  ],
} as unknown as Squad;

const ranking = {
  tourney: { phases: [{ squads: [bracket, group] }] },
  scores: {
    scoreSquads: [
      {
        squadId: 1,
        scores: [
          { positionId: 1, rank: 1 },
          { positionId: 2, rank: 2 },
        ],
      },
    ],
  },
} as unknown as Ranking;

describe("simulation", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.resetAllMocks();
  });

  it("gives the places of the simulated final only in the simulation", () => {
    const rank = { squadId: 2, value: 1 } as Rank;
    expect(getPlace(rank, ranking).positionId).toBeUndefined();
    const simulated = toSimulatedRanking(ranking);
    expect(getPlace(rank, simulated).positionId).toBe(4);
    expect(hasEstimates(ranking)).toBe(true);
    expect(hasEstimates(simulated)).toBe(false);
  });

  it("gives the path of a team, from its group to its final", () => {
    expect(
      getTeamPath(ranking, 102).map(({ rank, match }) => rank ?? match?.id),
    ).toEqual([2, 3]);
  });

  it("counts the places won or lost by team", () => {
    const { scores } = ranking.scores.scoreSquads[0];
    const after = [
      { positionId: 2, rank: 1 },
      { positionId: 1, rank: 2 },
    ] as Score[];
    expect([...getMoves([ranking, after], [ranking, scores])]).toEqual([
      [2, 1],
      [1, -1],
    ]);
  });

  it("sends the tried scores only while the simulation is on", async () => {
    setTries("123", { 3: { scoreA: 4, scoreB: 1 } });
    const get = mockGet("123/ranking", "real", "getRanking");
    const post = mockPost(
      "123/simulation",
      (tries) => {
        expect(tries).toEqual([{ matchId: 3, scoreA: 4, scoreB: 1 }]);
        return "simulated";
      },
      "simulate",
    );
    expect(await cjoliService.getRanking("123")).toBe("real");
    sessionStorage.setItem("useEstimate", "true");
    expect(await cjoliService.getRanking("123")).toBe("simulated");
    expect(get).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledTimes(1);
  });
});
