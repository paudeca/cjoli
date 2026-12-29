import dayjs from "dayjs";
import { describe, expect, it } from "vitest";
import { Match, Rank, Ranking, Squad } from "../../models";
import { getPlace } from "../rank/places";

const final = (matchOrder: number, others: Partial<Match>) =>
  ({
    id: matchOrder,
    matchType: "Final",
    matchOrder,
    time: `2027-01-03T1${matchOrder}:00:00`,
    positionIdA: matchOrder * 10,
    positionIdB: matchOrder * 10 + 1,
    scoreA: 0,
    scoreB: 0,
    ...others,
  }) as Match;

const getPositions = (
  type: Squad["type"],
  matches: Match[],
  { game = 1, now = "2027-01-03" } = {},
) => {
  const ranking = {
    tourney: {
      endTime: "2027-01-03T18:00:00",
      phases: [{ squads: [{ id: 1, type, matches }] }],
    },
    scores: {
      scoreSquads: [
        {
          squadId: 1,
          scores: [1, 2, 3, 4].map((positionId) => ({ positionId, game })),
        },
      ],
    },
  } as unknown as Ranking;
  return [1, 2, 3, 4].map(
    (value) =>
      getPlace({ squadId: 1, value } as Rank, ranking, dayjs(now)).positionId,
  );
};

describe("getPlace", () => {
  it("gives the places of each final once it is played", () => {
    expect(
      getPositions("Bracket", [
        final(2, { done: true, scoreA: 1, scoreB: 3 }),
        final(1, {}),
      ]),
    ).toEqual([undefined, undefined, 21, 20]);
  });

  it("knows the winner of a shootout", () => {
    const [first, second] = getPositions("Bracket", [
      final(1, { done: true, scoreA: 2, scoreB: 2, winnerB: true }),
    ]);
    expect([first, second]).toEqual([11, 10]);
  });

  it("keeps the order of the server without a winner", () => {
    expect(getPositions("Bracket", [final(1, { done: true })])[0]).toBe(1);
  });

  it("waits for all the matches of a group", () => {
    const matches = [final(1, { done: true }), final(2, {})];
    expect(getPositions("Ranking", matches)[0]).toBeUndefined();
    expect(getPositions("Ranking", matches.slice(0, 1))[0]).toBe(1);
    // a match never scored in a past tourney
    expect(getPositions("Ranking", matches, { now: "2027-01-05" })[0]).toBe(1);
    // a final never played
    expect(
      getPositions("Ranking", matches, { game: 0, now: "2027-01-05" })[0],
    ).toBeUndefined();
  });
});
