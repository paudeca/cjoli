import { fireEvent, screen } from "@testing-library/react";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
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
import { EventPhase } from "../../../models";
import MatchesStack from "../MatchesStack";

const mockNavigate = vi.fn();
vi.mock("react-router-dom", async (original) => ({
  ...(await original<object>()),
  useNavigate: () => mockNavigate,
}));

const phase = {
  ...createPhase({
    id: 1,
    squads: [
      createSquad({
        id: 1,
        positions: [1, 2, 3].map((id) =>
          createPosition({ id, teamId: id, squadId: 1 }),
        ),
        matches: [1, 2].map((id) => ({
          ...createMatch({ id, phaseId: 1, squadId: 1, time: new Date() }),
          positionIdA: id,
          positionIdB: 3,
        })),
      }),
    ],
  }),
  events: [
    {
      id: 9,
      name: "Lunch",
      eventType: "Lunch",
      time: new Date(),
      positionIds: [1],
      squadIds: [],
    } as unknown as EventPhase,
  ],
};

describe("Matches of a visitor", () => {
  beforeEach(async () => {
    vi.resetAllMocks();
    reset();
    vi.mocked(localStorage.getItem).mockImplementation((key) =>
      key == "favoriteTeamId" ? "1" : null,
    );
    const Page = initPage(MatchesStack, () => {
      const { loadRanking } = useCJoli();
      useEffect(() => {
        const teams = [1, 2, 3].map((id) => createTeam({ id }));
        const tourney = createTourney({ id: 1, teams, phases: [phase] });
        loadRanking(createRanking({ tourney }));
      }, [loadRanking]);
    });
    await renderPage(<Page phase={phase} />);
  });

  it("shows only the matches of my team", () => {
    screen.getByTestId("match-2");
    screen.getByText(/Lunch/);
    fireEvent.click(screen.getByRole("button", { name: /My team/ }));
    screen.getByTestId("match-1");
    expect(screen.queryByTestId("match-2")).toBeNull();
    expect(screen.queryByText(/Lunch/)).toBeNull();
  });

  it("opens the sheet from anywhere in the match, once", () => {
    fireEvent.click(screen.getByTestId("match-1"));
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId("sheet-m1"));
    expect(mockNavigate).toHaveBeenCalledTimes(2);
  });
});
