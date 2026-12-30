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
  createUser,
  initPage,
  mockGet,
  renderPage,
} from "../../../__tests__/testUtils";
import axios from "axios"; // after testUtils, which mocks it
import { useCJoli } from "../../../hooks/useCJoli";
import { useUser } from "../../../hooks/useUser";
import { Match } from "../../../models";
import MatchForecasts from "../MatchForecasts";

const HOUR = 3600 * 1000;

const match = createMatch({
  id: 1,
  positionIdA: 1,
  positionIdB: 2,
  done: true,
  time: new Date(Date.now() - HOUR),
});

const tourney = createTourney({
  id: 1,
  teams: [
    createTeam({ id: 1, name: "Rouen" }),
    createTeam({ id: 2, name: "Lyon" }),
  ],
  phases: [
    createPhase({
      id: 1,
      squads: [
        createSquad({
          id: 1,
          positions: [
            createPosition({ id: 1, teamId: 1 }),
            createPosition({ id: 2, teamId: 2 }),
          ],
          matches: [],
        }),
      ],
    }),
  ],
});

const render = (match: Match) => {
  const Page = initPage(MatchForecasts, () => {
    const { loadRanking } = useCJoli();
    const { loadUser } = useUser();
    useEffect(() => {
      loadRanking(createRanking({ tourney }));
      loadUser(createUser({ id: 7 }));
    }, [loadRanking, loadUser]);
  });
  return renderPage(<Page match={match} />);
};

describe("MatchForecasts", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("shows the opinion of the players, and my points", async () => {
    const create = (userId: number, scoreA: number, scoreB: number) => ({
      userId,
      login: `player${userId}`,
      scoreA,
      scoreB,
      betScore: userId,
    });
    mockGet(
      "match/1/forecasts",
      [create(7, 1, 2), create(5, 3, 1), create(3, 4, 0)],
      "forecasts",
    );
    await render(match);
    const opinions = (await screen.findAllByText(/% saw/)).map(
      (e) => e.textContent,
    );
    expect(opinions).toEqual(["67% saw Rouen win", "33% saw Lyon win"]);
    expect(screen.getByText("Your forecast").textContent).toBe(
      "Your forecast1 – 2+7",
    );
    expect(screen.queryByText("player5")).toBeNull();
    fireEvent.click(screen.getByText("3 forecasts"));
    screen.getByText("player5");
  });

  it("asks nothing before the match", async () => {
    await render({ ...match, done: false, time: new Date(Date.now() + HOUR) });
    expect(axios.get).not.toHaveBeenCalled();
    expect(screen.queryByTestId("matchForecasts")).toBeNull();
  });
});
