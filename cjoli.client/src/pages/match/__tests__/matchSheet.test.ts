import { describe, expect, it } from "vitest";
import { Match, MatchEvent, Ranking } from "../../../models";
import { getGroupRank, getTimeline } from "../matchSheet";

const events = [
  { id: 1, type: "Start", minute: 0 },
  { id: 2, type: "Goal", team: "B", minute: 3 },
  { id: 3, type: "Goal", team: "A", minute: 9 },
] as MatchEvent[];
const timeline = (match: Partial<Match>) =>
  getTimeline({ matchEvents: events, ...match } as Match).map(
    ({ event, score }) => [event.id, score],
  );

describe("matchSheet", () => {
  it("gives the score after each goal, the last event first when live", () => {
    expect(timeline({})).toEqual([
      [3, "1 – 1"],
      [2, "0 – 1"],
      [1, undefined],
    ]);
    expect(timeline({ done: true, scoreA: 1, scoreB: 1 })).toEqual([
      [1, undefined],
      [2, "0 – 1"],
      [3, "1 – 1"],
    ]);
    // a goal is missing in the sheet
    expect(timeline({ done: true, scoreA: 2, scoreB: 1 })[1]).toEqual([
      2,
      undefined,
    ]);
  });

  it("finds the rank in the group of the match, else in the last one", () => {
    const squads = [
      { id: 1, type: "Ranking" },
      { id: 2, type: "Ranking" },
      { id: 3, type: "Bracket" },
    ];
    const scoreSquads = squads.map(({ id }) => ({
      squadId: id,
      scores: [
        { teamId: 7, rank: id, game: 2 },
        { teamId: 8, rank: 4, game: 0 },
      ],
    }));
    const ranking = {
      tourney: { phases: [{ squads }] },
      scores: { scoreSquads },
    } as unknown as Ranking;
    expect(getGroupRank(ranking, 7, 1)?.rank).toBe(1);
    expect(getGroupRank(ranking, 7, 3)?.rank).toBe(2);
    expect(getGroupRank(ranking, 8, 1)).toBeUndefined();
  });
});
