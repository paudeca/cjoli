import { screen } from "@testing-library/react";
import WS from "jest-websocket-mock";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRanking,
  createTourney,
  mockGet,
  mockGetRanking,
  renderPageWithRoute,
} from "../../__tests__/testUtils";
import { Ranking } from "../../models";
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
