import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMatch,
  createPhase,
  createPosition,
  createRanking,
  createSquad,
  createTeam,
  createTourney,
  renderPage,
  reset,
} from "../../__tests__/testUtils";
import axios from "axios";
import dayjs from "dayjs";
import CastPage from "../CastPage";

vi.mock("react-use-websocket", () => ({
  default: () => ({ sendJsonMessage: vi.fn(), lastJsonMessage: null }),
}));

const current = () =>
  screen
    .getAllByRole("button")
    .find((b) => b.getAttribute("aria-current") == "true")
    ?.getAttribute("aria-label");

const wait = (ms: number) =>
  act(async () => {
    vi.advanceTimersByTime(ms);
  });

const renderCast = async (path: string, xl = true, players = 0) => {
  const match = { positionIdA: 1, positionIdB: 2, squadId: 1, phaseId: 1 };
  const squad = createSquad({
    id: 1,
    positions: [
      createPosition({ id: 1, teamId: 1 }),
      createPosition({ id: 2, teamId: 2 }),
    ],
    matches: [
      createMatch({
        ...match,
        id: 1,
        done: true,
        scoreA: 4,
        scoreB: 2,
        time: dayjs().subtract(1, "day").toDate(),
      }),
      createMatch({ ...match, id: 2, time: dayjs().add(1, "day").toDate() }),
    ],
  });
  const tourney = createTourney({
    id: 1,
    phases: [createPhase({ id: 1, squads: [squad] })],
    teams: [createTeam({ id: 1 }), createTeam({ id: 2 })],
  });
  const ranking = createRanking({ tourney });
  Object.assign(ranking.scores, {
    scoreSquads: [
      {
        squadId: 1,
        scores: [1, 2].map((id) => ({
          ...ranking.scores.scoreTourney,
          positionId: id,
          teamId: id,
          rank: id,
        })),
      },
    ],
  });
  const userIds = [...Array(players).keys()].map((i) => i + 1);
  ranking.scores.bet = {
    // the robot, then the players
    scores: [0, ...userIds].map((userId) => ({
      userId,
      score: 50 - userId,
      perfect: 1,
    })),
    users: userIds.map((id) => ({ id, login: `player${id}` })),
    teams: [],
  } as unknown as typeof ranking.scores.bet;
  vi.mocked(axios.get).mockImplementation(async (url) => ({
    data: url.includes("ranking")
      ? ranking
      : { messages: [{ id: 1, mediaUrl: "photo.png" }] },
  }));
  await renderPage(<CastPage xl={xl} />, path);
  await screen.findByLabelText(players ? "1 / 6" : "1 / 5");
};

describe("CastPage", () => {
  beforeEach(() => {
    reset();
    // the queries need the real setTimeout
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.mocked(axios.get).mockReset();
  });

  it("shows each slide in turn", async () => {
    await renderCast("/");
    // no score before the match
    expect(screen.getByTestId("now").textContent).not.toMatch(/0 – 0/);
    await wait(12000);
    expect(screen.getByTestId("results-0").textContent).toContain("4 – 2");
    await wait(12000);
    expect(document.querySelector("img")?.getAttribute("src")).toBe(
      "photo.png",
    );
    await wait(12000);
    expect(screen.getByTestId("squad-1-0").textContent).toContain("team1");
    await wait(12000);
    screen.getByRole("img", { name: "Follow the tourney" });
    screen.getByRole("img", { name: "Send your photos" });
    // a match can still be guessed
    screen.getByRole("img", { name: "Guess the scores!" });
    await wait(12000);
    expect(current()).toBe("1 / 5");
  });

  it("shows the podium of the forecasts, without the robot", async () => {
    await renderCast("/", true, 4);
    fireEvent.click(screen.getByLabelText("Previous"));
    fireEvent.click(screen.getByLabelText("Previous"));
    const rows = screen.getByTestId("forecasts").querySelectorAll("tr");
    expect([...rows].map((r) => r.textContent)).toEqual([
      "🥇player149",
      "🥈player248",
      "🥉player347",
    ]);
  });

  it("changes the slide with the buttons", async () => {
    await renderCast("/");
    fireEvent.click(screen.getByLabelText("Previous"));
    expect(current()).toBe("5 / 5");
    fireEvent.click(screen.getByLabelText("Next"));
    expect(current()).toBe("1 / 5");
  });

  it("limits the duration with the time parameter, and pauses", async () => {
    await renderCast("/?time=2000");
    await wait(2000);
    expect(current()).toBe("2 / 5");
    fireEvent.click(screen.getByLabelText("Pause"));
    await wait(20000);
    expect(current()).toBe("2 / 5");
    fireEvent.click(screen.getByLabelText("Resume"));
    await wait(2000);
    expect(current()).toBe("3 / 5");
  });

  it("opens the full screen", async () => {
    const requestFullscreen = vi.fn(async () => undefined);
    document.documentElement.requestFullscreen = requestFullscreen;
    await renderCast("/", false);
    await act(async () => {
      fireEvent.click(screen.getByLabelText("Full screen"));
    });
    expect(requestFullscreen).toHaveBeenCalled();
  });
});
