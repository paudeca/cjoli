import { act, fireEvent, screen } from "@testing-library/react";
import WS from "jest-websocket-mock";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMatch,
  createPhase,
  createRanking,
  createSquad,
  createTeam,
  createTourney,
  mockGet,
  mockGetRanking,
  renderPageWithRoute,
} from "../../__tests__/testUtils";
import axios from "axios"; // after testUtils, which mocks it
import { Position, Ranking, User } from "../../models";
import { Forecast } from "../../models/Forecast";
import * as cjoliService from "../../services/cjoliService";
import ForecastPage from "../ForecastPage";
import { hasForecasts } from "../rank/places";

const url = import.meta.env.VITE_API_WS;

const createForecasts = (...userIds: number[]) => {
  const ranking = createRanking({
    tourney: createTourney({ id: 1 }),
  }) as Ranking;
  ranking.scores.bet = {
    scores: userIds.map((userId) => ({ userId, score: 12 })),
    users: [{ id: 7, login: "marie", configs: [] }],
  } as unknown as Ranking["scores"]["bet"];
  return ranking;
};

const HOUR = 3600 * 1000;

const createMatches = () => {
  const match = { positionIdA: 11, positionIdB: 12, phaseId: 1, squadId: 1 };
  const time = new Date(Date.now() + HOUR);
  return createRanking({
    tourney: createTourney({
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
                { id: 11, teamId: 1 },
                { id: 12, teamId: 2 },
                { id: 13, teamId: 0 },
              ] as Position[],
              matches: [
                createMatch({ ...match, id: 1, time }),
                createMatch({ ...match, id: 2, time, shot: true }),
                // started
                createMatch({
                  ...match,
                  id: 3,
                  time: new Date(Date.now() - HOUR),
                }),
                // a team of the final is not known
                createMatch({ ...match, id: 4, time, positionIdB: 13 }),
              ],
            }),
          ],
        }),
      ],
    }),
  }) as Ranking;
};

// the calls of the page, in any order
const mockApi = (user: Partial<User> | "", forecasts: Forecast[] = []) => {
  const ranking = createMatches();
  const get = vi.mocked(axios.get).mockImplementation((url) => {
    const data = url.endsWith("/ranking")
      ? ranking
      : url.endsWith("/forecasts")
        ? forecasts
        : url.endsWith("/code")
          ? "ABC234"
          : user;
    return Promise.resolve({ data });
  });
  const post = vi.mocked(axios.post).mockImplementation((url) =>
    Promise.resolve({
      data: url.endsWith("/user/player")
        ? { login: "marie", password: "ABC234" }
        : url.endsWith("Config")
          ? ranking
          : "token",
    }),
  );
  return { get, post };
};

const PLAYER: Partial<User> = {
  id: 7,
  login: "marie",
  role: "PLAYER",
  configs: [],
};

const click = (element: HTMLElement) =>
  act(async () => {
    fireEvent.click(element);
  });

describe("My forecasts", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("starts with a nickname and a team", async () => {
    const { post } = mockApi(PLAYER);
    await renderPageWithRoute("123", <ForecastPage />);
    const play = await screen.findByRole("button", { name: "Play" });
    expect(play).toHaveProperty("disabled", true);
    fireEvent.change(screen.getByLabelText("Nickname"), {
      target: { value: "marie" },
    });
    expect(play).toHaveProperty("disabled", true);
    fireEvent.keyDown(screen.getByLabelText("Your team"), {
      key: "ArrowDown",
      code: "ArrowDown",
    });
    await click(screen.getByText("Rouen"));
    await click(play);
    await screen.findByText("ABC234");
    expect(
      post.mock.calls.map(([url]) => String(url).split("/").pop()),
    ).toEqual(["player", "login", "saveUserConfig"]);
    expect(post.mock.calls[2][1]).toMatchObject({
      tourneyId: 1,
      favoriteTeamId: 1,
    });
  });

  it("comes back with the code", async () => {
    mockApi(PLAYER);
    const login = vi.spyOn(cjoliService, "login").mockResolvedValue(true);
    await renderPageWithRoute("123", <ForecastPage />);
    await click(await screen.findByText("I already have a code"));
    fireEvent.change(screen.getByLabelText("Nickname"), {
      target: { value: "marie" },
    });
    fireEvent.change(screen.getByLabelText("Code or password"), {
      target: { value: "abc234" },
    });
    await click(screen.getByRole("button", { name: "Play" }));
    expect(login).toHaveBeenCalledWith({ login: "marie", password: "abc234" });
    await screen.findByTestId("forecast-1");
    login.mockRestore();
  });

  it("fills the matches to come", async () => {
    const { post } = mockApi(PLAYER, [{ matchId: 1, scoreA: 3, scoreB: 1 }]);
    const login = vi.spyOn(cjoliService, "login").mockResolvedValue(true);
    await renderPageWithRoute("123", <ForecastPage />);
    await click(await screen.findByText("I already have a code"));
    fireEvent.change(screen.getByLabelText("Nickname"), {
      target: { value: "marie" },
    });
    fireEvent.change(screen.getByLabelText("Code or password"), {
      target: { value: "abc234" },
    });
    await click(screen.getByRole("button", { name: "Play" }));
    await screen.findByText("1 match to fill in");
    screen.getByText("Forecast saved");
    expect(screen.queryByTestId("forecast-3")).toBeNull();
    expect(screen.queryByTestId("forecast-4")).toBeNull();

    // the second match needs a winner
    const confirm = screen.getByRole("button", { name: "Confirm" });
    expect(confirm).toHaveProperty("disabled", true);
    fireEvent.click(screen.getAllByRole("button", { name: "+1 Lyon" })[1]);
    await click(confirm);
    expect(post).toHaveBeenLastCalledWith(
      expect.stringContaining("/123/forecast"),
      { matchId: 2, scoreA: 0, scoreB: 1 },
    );
    screen.getByText("All your forecasts are made");
    login.mockRestore();
  });
});

describe("ForecastPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });
  afterEach(() => {
    WS.clean();
  });

  it("ranks the players and the robot", async () => {
    mockGet("123/ranking", createForecasts(7, 0), "forecasts");
    await renderPageWithRoute("123", <ForecastPage />);
    screen.getByText("marie");
    screen.getByText("The robot");
    screen.getByText("+10");
  });

  it("is hidden when only the robot played", () => {
    expect(hasForecasts(createForecasts(0))).toBe(false);
    expect(hasForecasts(createForecasts(7, 0))).toBe(true);
    expect(hasForecasts(undefined)).toBe(false);
  });

  it("updateRanking", async () => {
    const uid = "123";
    const get = mockGetRanking(uid);
    const server = new WS(`${url}/server/ws`, { jsonProtocol: true });

    await renderPageWithRoute(uid, <ForecastPage />);
    await server.connected;
    screen.getByText(/Nobody has made a forecast/);

    server.send({ type: "updateRanking" });
    expect(get).toHaveBeenCalledTimes(2);

    server.close();
  });
});
