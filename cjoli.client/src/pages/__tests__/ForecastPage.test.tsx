import { act, fireEvent, screen } from "@testing-library/react";
import WS from "jest-websocket-mock";
import { useEffect } from "react";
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
import { useUser } from "../../hooks/useUser";
import { Position, Ranking, User } from "../../models";
import { Forecast } from "../../models/Forecast";
import * as cjoliService from "../../services/cjoliService";
import ForecastPage from "../ForecastPage";
import ForecastCard from "../home/ForecastCard";
import { hasForecasts } from "../rank/places";

const url = import.meta.env.VITE_API_WS;

const createForecasts = (...userIds: number[]) => {
  const ranking = createRanking({
    tourney: createTourney({
      id: 1,
      teams: [createTeam({ id: 1, name: "Rouen" })],
    }),
  }) as Ranking;
  ranking.scores.bet = {
    scores: userIds.map((userId) => ({ userId, score: 12, perfect: 1 })),
    users: [7, 8].map((id) => ({
      id,
      login: `player${id}`,
      configs: [{ tourneyId: 1, favoriteTeamId: 1 }],
    })),
    teams: [{ teamId: 1, score: 9.7, players: 2 }],
  } as unknown as Ranking["scores"]["bet"];
  return ranking;
};

const Connect = ({ id }: { id: number }) => {
  const { loadUser } = useUser();
  useEffect(() => loadUser({ id, login: "me" } as User), [id, loadUser]);
  return null;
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

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const comeBack = async () => {
  const login = vi.spyOn(cjoliService, "login").mockResolvedValue(true);
  await renderPageWithRoute("123", <ForecastPage />);
  await click(await screen.findByText("I already have a code"));
  fill("Nickname", "marie");
  fill("Code or password", "abc234");
  await click(screen.getByRole("button", { name: "Play" }));
  await screen.findByTestId("forecast-1");
  return login;
};

describe("My forecasts", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("starts with a nickname and a team", async () => {
    const { post } = mockApi(PLAYER);
    await renderPageWithRoute("123", <ForecastPage />);
    const play = await screen.findByRole("button", { name: "Play" });
    expect(play).toHaveProperty("disabled", true);
    fill("Nickname", "marie");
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
    const login = await comeBack();
    expect(login).toHaveBeenCalledWith({ login: "marie", password: "abc234" });
    login.mockRestore();
  });

  it("fills the matches to come", async () => {
    const { post } = mockApi(PLAYER, [{ matchId: 1, scoreA: 3, scoreB: 1 }]);
    const login = await comeBack();
    await screen.findByText("1 match to fill in");
    screen.getByText(/All the matches count/);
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

  it("clears a forecast", async () => {
    mockApi(PLAYER, [{ matchId: 1, scoreA: 3, scoreB: 1 }]);
    const login = await comeBack();
    // refused once the match has started: the forecast stays
    const remove = vi.mocked(axios.delete).mockRejectedValueOnce(new Error());
    const name = "Clear my forecast Rouen - Lyon";
    await click(screen.getByRole("button", { name }));
    screen.getByText("1 match to fill in");
    remove.mockResolvedValueOnce({});
    await click(screen.getByRole("button", { name }));
    expect(remove).toHaveBeenLastCalledWith(
      expect.stringContaining("/123/forecast/1"),
    );
    screen.getByText("2 matches to fill in");
    expect(screen.queryByRole("button", { name })).toBeNull();
    const inputs = screen.getByTestId("forecast-1").querySelectorAll("input");
    expect([...inputs].map(({ value }) => value)).toEqual(["0", "0"]);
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

  it("ranks the players and the teams, with the robot between them", async () => {
    mockGet("123/ranking", createForecasts(7, 0, 8), "forecasts");
    await renderPageWithRoute("123", <ForecastPage />);
    const row = (await screen.findByText("player7")).closest("tr")!;
    // the same result: the same place, and none for the robot
    expect(row.textContent).toBe("🥇player7Rouen112");
    expect(screen.getAllByText("🥇")).toHaveLength(3);
    expect(row.nextSibling?.textContent).toBe("The robot112");
    screen.getByText("9.7");
    screen.getByText("+10");
  });

  it("shows the first players on the page of the tourney", async () => {
    mockGet("123/ranking", createForecasts(7, 0, 8), "forecasts");
    await renderPageWithRoute(
      "123",
      <>
        <ForecastPage />
        <ForecastCard />
      </>,
    );
    const card = await screen.findByTestId("forecastCard");
    expect(card.querySelector("a")!.getAttribute("href")).toBe("/123/forecast");
    expect(
      [...card.querySelectorAll("li")].map((li) => li.textContent),
    ).toEqual(["🥇player712", "🥇player812"]);
  });

  it.each([
    [15, "3 points ahead of the robot"],
    [11, "1 point behind the robot"],
    [12, "Level with the robot"],
  ])("compares my %s points with the robot", async (score, text) => {
    const ranking = createForecasts(7, 0);
    ranking.scores.bet.scores[0].score = score;
    mockGet("123/ranking", ranking, "forecasts");
    await renderPageWithRoute(
      "123",
      <>
        <Connect id={7} />
        <ForecastPage />
        <ForecastCard />
      </>,
    );
    await screen.findByText(text);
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
    screen.getByText(/The ranking starts/);

    server.send({ type: "updateRanking" });
    expect(get).toHaveBeenCalledTimes(2);

    server.close();
  });
});
