import { describe, expect, it } from "vitest";
import {
  createPhase,
  createPosition,
  createRanking,
  createScore,
  createSquad,
  createTeam,
  createTourney,
  initPage,
  renderPage,
  reset,
} from "../../../__tests__/testUtils";
import RankingStack from "../RankingStack";
import { fireEvent, screen } from "@testing-library/react";
import { useCJoli } from "../../../hooks/useCJoli";
import { useEffect } from "react";
import { Ranking } from "../../../models";
import { Route, Routes } from "react-router-dom";

const phase = { id: 1, name: "name", squads: [], events: [] };

describe("RankingStack", () => {
  it("render", async () => {
    const tourney = createTourney({
      id: 1,
      phases: [1, 2].map((i) => ({
        id: i,
        name: `phase${i}`,
        squads: [],
        events: [],
      })),
    });
    const ranking = createRanking({ tourney });
    const Page = initPage(RankingStack, () => {
      const { loadRanking } = useCJoli();
      useEffect(() => {
        loadRanking(ranking);
      }, [loadRanking]);
    });
    await renderPage(<Page phase={phase} />);
    screen.getByText("phase1");
    screen.getByText("phase2");
  });

  it("filterSquad", async () => {
    const tourney = createTourney({
      id: 1,
      phases: [1, 2].map((i) => ({
        id: i,
        name: `phase${i}`,
        squads: [],
        events: [],
      })),
    });
    const ranking = createRanking({ tourney });
    const Page = initPage(RankingStack, () => {
      const { loadRanking } = useCJoli();
      useEffect(() => {
        loadRanking(ranking);
      }, [loadRanking]);
    });
    await renderPage(
      <Routes>
        <Route path="/:phaseId/:squadId" element={<Page phase={phase} />} />
      </Routes>,
      "/1/1",
    );
    screen.getByText("phase1");
    expect(screen.queryByText("phase2")).toBeNull();
  });

  it("selectPhase", async () => {
    const tourney = createTourney({
      id: 1,
      phases: [1, 2].map((i) => ({
        id: i,
        name: `phase${i}`,
        squads: [],
        events: [],
      })),
    });
    const ranking = createRanking({ tourney });
    const Page = initPage(RankingStack, () => {
      const { loadRanking } = useCJoli();
      useEffect(() => {
        loadRanking(ranking);
      }, [loadRanking]);
    });
    await renderPage(<Page phase={phase} />);
    fireEvent.click(screen.getByText("phase2"));
  });

  it("mobile details", async () => {
    const squad = createSquad({
      id: 1,
      name: "squad1",
      positions: [createPosition({ id: 1, teamId: 1, squadId: 1 })],
    });
    const phase = createPhase({ id: 1, squads: [squad] });
    const tourney = createTourney({
      id: 1,
      teams: [createTeam({ id: 1 })],
      phases: [phase],
    });
    const ranking = createRanking({ tourney });
    const score = { ...createScore(), positionId: 1, teamId: 1, shutOut: 7 };
    const Page = initPage(RankingStack, () => {
      const { loadRanking } = useCJoli();
      useEffect(() => {
        loadRanking({
          ...ranking,
          scores: {
            ...ranking.scores,
            scoreSquads: [{ squadId: 1, scores: [score] }],
          },
        } as Ranking);
      }, [loadRanking]);
    });
    reset();
    await renderPage(<Page phase={phase} />);
    screen.getByRole("button", { name: /favorite/i });
    expect(screen.queryByText("BL:7")).toBeNull();
    fireEvent.click(screen.getByTestId("allStats"));
    screen.getByText("BL:7");
  });
});
