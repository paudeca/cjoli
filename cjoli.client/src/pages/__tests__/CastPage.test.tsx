import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createPhase,
  createRanking,
  createTeam,
  createTourney,
  renderPage,
  reset,
} from "../../__tests__/testUtils";
import axios from "axios";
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

const renderCast = async (path: string) => {
  const tourney = createTourney({
    id: 1,
    phases: [createPhase({ id: 1 })],
    teams: [createTeam({ id: 1 }), createTeam({ id: 2 })],
  });
  vi.mocked(axios.get).mockImplementation(async (url) => ({
    data: url.includes("ranking")
      ? createRanking({ tourney })
      : { messages: [{ id: 1, mediaUrl: "photo.png" }] },
  }));
  await renderPage(<CastPage xl />, path);
  await screen.findByLabelText("1 / 4");
};

describe("CastPage", () => {
  beforeEach(() => {
    reset();
    // the queries need the real setTimeout
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    vi.stubGlobal("scrollTo", vi.fn());
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.mocked(axios.get).mockReset();
  });

  it("shows each slide in turn", async () => {
    await renderCast("/");
    expect(current()).toBe("1 / 4");
    screen.getByTestId("ranking");
    await wait(5000);
    screen.getByTestId("matches");
    await wait(5000);
    screen.getByTestId("team");
    await wait(5000);
    expect(document.querySelector("img")?.getAttribute("src")).toBe(
      "photo.png",
    );
    await wait(5000);
    expect(current()).toBe("1 / 4");
  });

  it("changes the slide with the buttons", async () => {
    await renderCast("/");
    fireEvent.click(screen.getByLabelText("Previous"));
    expect(current()).toBe("4 / 4");
    fireEvent.click(screen.getByLabelText("Next"));
    expect(current()).toBe("1 / 4");
  });

  it("limits the duration with the time parameter", async () => {
    await renderCast("/?time=2000");
    await wait(2000);
    expect(current()).toBe("2 / 4");
  });
});
