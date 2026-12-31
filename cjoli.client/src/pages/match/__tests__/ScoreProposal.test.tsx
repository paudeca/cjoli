import { act, fireEvent, screen, within } from "@testing-library/react";
import dayjs from "dayjs";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMatch,
  createPhase,
  createPosition,
  createRanking,
  createSquad,
  createTeam,
  createTourney,
  renderPage,
} from "../../../__tests__/testUtils";
import axios from "axios";
import { EventPhase, Match, ScoreEntry, Tourney } from "../../../models";
import { openLink } from "../../../services/shareLinks";
import HomePage from "../../HomePage";
import MainPage from "../../MainPage";

const UID = "123";
const FORMAT = "YYYY-MM-DDTHH:mm:ss";

const entry = (
  source: ScoreEntry["source"],
  scoreA: number,
  scoreB: number,
): ScoreEntry => ({ source, scoreA, scoreB, time: dayjs().format(FORMAT) });

const render = async (
  rights: { isTable: boolean; teamIds: number[] },
  data: Partial<Match> = {},
  others: { tourney?: Partial<Tourney>; events?: EventPhase[] } = {},
) => {
  const match = {
    ...createMatch({
      id: 1,
      squadId: 1,
      phaseId: 1,
      positionIdA: 1,
      positionIdB: 2,
      time: dayjs().subtract(2, "hour").format(FORMAT),
    }),
    teamIdA: 1,
    teamIdB: 2,
    ...data,
  };
  const ranking = createRanking({
    tourney: {
      ...createTourney({
        id: 1,
        teams: [createTeam({ id: 1 }), createTeam({ id: 2 })],
        phases: [
          {
            ...createPhase({
              id: 1,
              squads: [
                createSquad({
                  id: 1,
                  positions: [
                    createPosition({ id: 1, teamId: 1 }),
                    createPosition({ id: 2, teamId: 2 }),
                  ],
                  matches: [match],
                }),
              ],
            }),
            events: others.events ?? [],
          },
        ],
      }),
      ...others.tourney,
    },
  });
  vi.mocked(localStorage.getItem).mockImplementation((key) =>
    key == "CJOLI_LINKS" ? "TOKEN" : null,
  );
  vi.mocked(axios.get).mockImplementation(async (url) => ({
    data: url.endsWith("/shareRights")
      ? rights
      : url.endsWith("/ranking")
        ? ranking
        : url.endsWith("/user")
          ? undefined
          : [{ uid: UID }],
  }));
  const post = vi.mocked(axios.post).mockResolvedValue({ data: ranking });
  await renderPage(
    <Routes>
      <Route path="/" element={<MainPage />}>
        <Route path=":uid" element={<HomePage />} />
      </Route>
    </Routes>,
    `/${UID}`,
  );
  return post;
};

describe("ScoreProposal", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("team gives its score", async () => {
    const post = await render({ isTable: false, teamIds: [2] });
    const block = within(await screen.findByTestId("toDo"));
    fireEvent.click(block.getByText("Enter the score"));
    for (const [side, value] of [
      ["A", "3"],
      ["B", "1"],
    ]) {
      fireEvent.change(screen.getByTestId(`score${side}`), {
        target: { value },
      });
    }
    await act(async () => fireEvent.click(screen.getByText("Save")));
    expect(post).toHaveBeenCalledWith(
      expect.stringContaining(`/${UID}/team/2/match/1/proposeScore`),
      { scoreA: 3, scoreB: 1 },
    );
  });

  it("team confirms the score of the other one", async () => {
    const post = await render(
      { isTable: false, teamIds: [2] },
      { scoreEntries: [entry("TeamA", 4, 2)] },
    );
    await act(async () =>
      fireEvent.click(await screen.findByText("This is the right score")),
    );
    expect(post).toHaveBeenCalledWith(
      expect.stringContaining("/team/2/match/1/proposeScore"),
      { scoreA: 4, scoreB: 2 },
    );
  });

  it("own score already given", async () => {
    await render(
      { isTable: false, teamIds: [1] },
      {
        scoreEntries: [entry("TeamA", 4, 2)],
        scoreValidationTime: dayjs().add(1, "hour").format(FORMAT),
      },
    );
    await screen.findByText("Scores sent (1)");
    screen.getByText(/^Final at/);
    screen.getByText("Correct");
    expect(screen.queryByText("This is the right score")).toBeNull();
  });

  it("future match", async () => {
    await render(
      { isTable: false, teamIds: [1] },
      { time: dayjs().add(1, "hour").format(FORMAT) },
    );
    expect(screen.queryByTestId("toDo")).toBeNull();
  });

  it("other team", async () => {
    await render({ isTable: false, teamIds: [3] });
    expect(screen.queryByTestId("toDo")).toBeNull();
  });

  it("scoring table decides", async () => {
    const post = await render(
      { isTable: true, teamIds: [] },
      { scoreEntries: [entry("TeamA", 4, 2), entry("TeamB", 4, 3)] },
    );
    await screen.findByText("The teams gave different scores");
    await act(async () =>
      fireEvent.click(screen.getAllByText("This is the right score")[1]),
    );
    expect(post).toHaveBeenCalledWith(
      expect.stringContaining(`/${UID}/saveMatch`),
      expect.objectContaining({ id: 1, scoreA: 4, scoreB: 3 }),
    );
  });
});

describe("what is late", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });
  const table = { isTable: true, teamIds: [] };
  const tourney = { tournify: "url", matchDuration: 20 };
  const ago = (minutes: number) =>
    dayjs().subtract(minutes, "minute").format(FORMAT);

  it("a score not received from Tournify", async () => {
    await render(table, { time: ago(45) }, { tourney });
    await screen.findByText("Scores not received from Tournify (1)");
  });

  it.each([
    ["just finished", ago(35)],
    ["old tourney", ago(60 * 24 * 30)],
  ])("%s: nothing to do", async (_, time) => {
    await render(table, { time }, { tourney });
    expect(screen.queryByTestId("toDo")).toBeNull();
  });

  it("a friendly match and a contest without result", async () => {
    const event = (
      id: number,
      eventType: EventPhase["eventType"],
      datas?: string,
    ) => ({
      id,
      eventType,
      datas,
      name: `event ${id}`,
      time: ago(120),
      positionIds: eventType == "Friendly" ? [1, 2] : [],
      squadIds: [],
    });
    await render(
      table,
      { done: true },
      {
        events: [
          event(1, "Friendly"),
          event(2, "Competition"),
          event(3, "Competition", JSON.stringify({ first: 1, done: true })),
          event(4, "Lunch"),
        ],
      },
    );
    const block = within(await screen.findByTestId("toDo"));
    block.getByText("Friendly matches and contests (2)");
    block.getByTestId("event-2");
  });
});

describe("openLink", () => {
  const token = "0123456789ABCDEF0123456789ABCDEF";
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("keeps the token and hides it from the address", () => {
    vi.mocked(localStorage.getItem).mockReturnValue(`OLD,${token}`);
    window.history.replaceState(null, "", `/uid/team/1#link=${token}`);
    expect(openLink()).toBe(true);
    expect(localStorage.setItem).toHaveBeenCalledWith(
      "CJOLI_LINKS",
      `${token},OLD`,
    );
    expect(window.location.hash).toBe("");
    expect(window.location.pathname).toBe("/uid/team/1");
  });

  it("ignores another hash", () => {
    window.history.replaceState(null, "", "/uid#link=a,b");
    expect(openLink()).toBe(false);
    expect(localStorage.setItem).not.toHaveBeenCalled();
  });
});
