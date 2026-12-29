import { screen } from "@testing-library/react";
import { useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import {
  createMatch,
  createPhase,
  createPosition,
  createRanking,
  createSquad,
  createTeam,
  createTourney,
  initPage,
  renderPage,
  reset,
} from "../../../__tests__/testUtils";
import { useCJoli } from "../../../hooks/useCJoli";
import { Match, Ranking, Score } from "../../../models";
import { getRatio, hasRank } from "../statValues";
import TeamView from "../TeamView";

const team = createTeam({ id: 1 });

// the team 1 is first at home, then away
const match = (id: number, values: Partial<Match>) => ({
  ...createMatch({
    id,
    phaseId: 1,
    squadId: 1,
    positionIdA: id % 2 ? 1 : 2,
    positionIdB: id % 2 ? 2 : 1,
    time: `2026-12-27T1${id}:00:00`,
  }),
  ...values,
});

const render = async (matches: Match[], score?: Partial<Score>) => {
  const ranking = createRanking({
    tourney: createTourney({
      id: 1,
      teams: [team, createTeam({ id: 2 })],
      phases: [
        createPhase({
          id: 1,
          squads: [
            createSquad({
              id: 1,
              positions: [1, 2].map((id) => createPosition({ id, teamId: id })),
              matches,
            }),
          ],
        }),
      ],
    }),
  }) as Ranking;
  if (score) ranking.scores.scoreTeams = { 1: score as Score };
  const Page = initPage(TeamView, () => {
    const { loadRanking } = useCJoli();
    useEffect(() => {
      loadRanking(ranking);
    }, [loadRanking]);
  });
  await renderPage(
    <Routes>
      <Route path="/:uid/:teamId" element={<Page team={team} />} />
    </Routes>,
    "/uid/1",
  );
};

const line = (id: number) => screen.getByTestId(`teamMatch-${id}`);

describe("Matches of a team", () => {
  beforeEach(reset);

  it("shows its score first and its result", async () => {
    await render([
      match(1, { done: true, scoreA: 3, scoreB: 1 }),
      match(2, { done: true, scoreA: 3, scoreB: 1 }),
      match(3, { done: true, scoreA: 2, scoreB: 2, winnerB: true }),
      match(4, { done: true, scoreA: 0, scoreB: 0, forfeitA: true }),
      match(5, { done: true, scoreA: 1, scoreB: 1 }),
      match(6, {}),
    ]);
    const results = [1, 2, 3, 4, 5].map(
      (id) =>
        `${line(id).firstElementChild!.textContent} ${line(id).querySelector("b")!.textContent}`,
    );
    expect(results).toEqual([
      "V 3 – 1",
      "D 1 – 3",
      "D 2 – 2",
      "V 0 – 0",
      "N 1 – 1",
    ]);
    expect(line(3).textContent).toContain("in the shootout");
    expect(line(4).textContent).toContain("Forfeit");
    // to play: the time instead of the score
    expect(line(6).querySelector("b")!.textContent).toBe("4:00 PM");
    expect(line(1).getAttribute("href")).toMatch(/match\/1$/);
  });

  it("hides the players when nobody knows them", async () => {
    await render([]);
    screen.getByText("No match");
    expect(screen.queryByText("Players")).toBeNull();
    expect(screen.queryByText(/Position/)).toBeNull();
  });

  it("gives a rank only to a value which has a meaning", () => {
    const rank = { rank: 0 };
    const score = {
      game: 4,
      penalty: 0,
      loss: 0,
      shutOut: 1,
      goalFor: 10,
      ranks: { penalty: rank, loss: rank, shutOut: rank },
    } as unknown as Score;
    expect(hasRank("penalty", score)).toBe(false);
    expect(hasRank("loss", score)).toBe(true);
    expect(hasRank("shutOut", score)).toBe(true);
    expect(hasRank("goalFor", score)).toBe(false);
    expect(getRatio("shutOut", score, "per match")).toBe("25 %");
    expect(getRatio("goalFor", score, "per match")).toBe("2.5 per match");
  });
});
