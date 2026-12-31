import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import dayjs from "dayjs";
import { useEffect } from "react";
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
  createUser,
  initPage,
  mockGet,
  mockPost,
  renderPage,
} from "../../__tests__/testUtils";
import { useUser } from "../../hooks/useUser";
import { Match, MatchEvent, Ranking, Tourney, User } from "../../models";
import { parsePlayers } from "../match/matchSheet";
import MatchPage from "../MatchPage";

const ranking = (values: Partial<Match>, tourney: Partial<Tourney> = {}) =>
  createRanking({
    tourney: {
      ...createTourney({
        id: 1,
        teams: [
          {
            ...createTeam({ id: 1 }),
            datas: { penalty: 0, players: "9 Dupont\n7 Martin" },
          },
          createTeam({ id: 2 }),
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
                matches: [
                  {
                    ...createMatch({
                      id: 1,
                      phaseId: 1,
                      squadId: 1,
                      positionIdA: 1,
                      positionIdB: 2,
                      time: "2026-12-27T10:00:00",
                    }),
                    ...values,
                  },
                ],
              }),
            ],
          }),
        ],
      }),
      matchDuration: 20,
      ...tourney,
    },
  }) as Ranking;

const goalA: MatchEvent = {
  id: 1,
  type: "Goal",
  team: "A",
  minute: 12,
  player: 9,
};

const render = async (
  user: User,
  values: Partial<Match>,
  tourney?: Partial<Tourney>,
) => {
  mockGet("uid/ranking", ranking(values, tourney), "ranking");
  const Page = initPage(MatchPage, () => {
    const { loadUser } = useUser();
    useEffect(() => {
      loadUser(user);
    }, [loadUser]);
  });
  await renderPage(
    <Routes>
      <Route path="/:uid/match/:matchId" element={<Page />} />
    </Routes>,
    "/uid/match/1",
  );
  await screen.findByText("Back");
};

const score = () =>
  ["A", "B"].map(
    (team) => screen.getByTestId(`sheet-score${team}`).textContent,
  );

describe("MatchPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("adds a goal then finishes the match with the score of the sheet", async () => {
    await render(createUser({ role: "ADMIN" }), { matchEvents: [goalA] });
    expect(score()).toEqual(["1", "0"]);

    let sent: MatchEvent | undefined;
    mockPost<MatchEvent, Ranking>(
      "uid/match/1/saveEvent",
      (data) => {
        sent = data;
        return ranking({ matchEvents: [goalA, { ...data, id: 2 }] });
      },
      "saveEvent",
    );
    await act(async () => {
      fireEvent.click(screen.getByTestId("add-Goal-B"));
    });
    // the clock at the last event: 20 - 12
    expect(
      screen.getByLabelText<HTMLInputElement>("Minutes remaining").value,
    ).toBe("8");
    // no roster for the team B: the number is typed
    fireEvent.change(screen.getByLabelText("Minutes remaining"), {
      target: { value: "5" },
    });
    fireEvent.change(screen.getByLabelText("Scorer (number)"), {
      target: { value: "10" },
    });
    await act(async () => {
      fireEvent.submit(document.querySelector("form")!);
    });
    expect(sent).toMatchObject({
      id: 0,
      type: "Goal",
      team: "B",
      minute: 15,
      player: 10,
    });
    expect(sent!.assist1).toBeUndefined();
    expect(score()).toEqual(["1", "1"]);

    let saved: Match | undefined;
    mockPost<Match, Ranking>(
      "uid/saveMatch",
      (data) => {
        saved = data;
        return ranking({ ...data, done: true });
      },
      "saveMatch",
    );
    await act(async () => {
      fireEvent.click(screen.getByText("Finish the match"));
    });
    expect(saved).toMatchObject({ scoreA: 1, scoreB: 1 });
    // the sheet of a finished match is not edited
    expect(screen.queryByTestId("add-Goal-A")).toBeNull();
    screen.getByText("Reopen the match");
  });

  it("clears the score and the sheet after a confirmation", async () => {
    await render(
      createUser({ role: "ADMIN" }),
      { done: true, scoreA: 1, scoreB: 0, matchEvents: [goalA] },
      { tournify: "url" },
    );
    const clear = mockPost<Match, Ranking>(
      "uid/clearMatch",
      () => ranking({}),
      "clearMatch",
    );
    await act(async () => {
      fireEvent.click(screen.getByText("Clear the score and the sheet"));
    });
    const text = screen.getByRole("dialog").textContent;
    expect(text).toContain("score 1 - 0");
    expect(text).toContain("Tournify");
    expect(clear).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByText("Yes"));
    });
    expect(screen.queryByText("Clear the score and the sheet")).toBeNull();
    expect(screen.queryByTestId("event-1")).toBeNull();
  });

  it("completes the sheet after the score of Tournify", async () => {
    await render(
      createUser({ role: "ADMIN" }),
      { done: true, scoreA: 3, scoreB: 1, matchEvents: [goalA] },
      { tournify: "link" },
    );
    expect(score()).toEqual(["3", "1"]);
    screen.getByTestId("add-Goal-A");
    expect(screen.queryByText("Start the match")).toBeNull();
  });

  it("starts the match", async () => {
    await render(createUser({ role: "ADMIN" }), {});
    expect(screen.queryByText("Live")).toBeNull();
    mockPost<MatchEvent, Ranking>(
      "uid/match/1/saveEvent",
      (data) => {
        expect(data).toEqual({ id: 0, type: "Start", minute: 0 });
        return ranking({ matchEvents: [{ ...data, id: 1 }] });
      },
      "saveEvent",
    );
    await act(async () => {
      fireEvent.click(screen.getByText("Start the match"));
    });
    screen.getByText("Live");
    screen.getByText("Start of the match");
    expect(score()).toEqual(["0", "0"]);
    expect(screen.queryByText("Start the match")).toBeNull();
  });

  it("starts with the whole match remaining for the first event", async () => {
    await render(createUser({ role: "ADMIN" }), {});
    await act(async () => {
      fireEvent.click(screen.getByTestId("add-Penalty-A"));
    });
    expect(
      screen.getByLabelText<HTMLInputElement>("Minutes remaining").value,
    ).toBe("20");
    expect(screen.queryByLabelText("Duration")).toBeNull();
  });

  it("is read only for the others, with the name of the player", async () => {
    await render(createUser({}), { matchEvents: [goalA] });
    expect(screen.getByTestId("event-1").textContent).toContain("#9 Dupont");
    expect(screen.queryByTestId("add-Goal-A")).toBeNull();
    expect(screen.queryByText("Finish the match")).toBeNull();
    expect(screen.queryByLabelText("Delete")).toBeNull();
  });

  it("shows the time and the forecast before the match, not a score", async () => {
    const before = {
      time: dayjs().add(3, "day").format("YYYY-MM-DDTHH:mm:ss"),
      teamIdA: 1,
      teamIdB: 2,
      estimate: { scoreA: 4, scoreB: 5 },
    };
    await render(createUser({}), before);
    expect(screen.queryByTestId("sheet-scoreA")).toBeNull();
    const time = screen.getByTestId("matchTime").textContent;
    expect(time).toContain(dayjs(before.time).format("LT"));
    expect(time).toContain("in 3 days");
    // no match played: only the forecast
    expect(screen.getByTestId("beforeMatch").textContent).toBe(
      "Before the match4Forecast5",
    );
  });

  it("tells who wins after the penalty shootout or a forfeit", async () => {
    await render(createUser({}), {
      done: true,
      scoreA: 2,
      scoreB: 2,
      winnerB: true,
    });
    expect(screen.getByTestId("winnerNote").textContent).toMatch(
      /^Victory after the penalty shootout : team2/,
    );
    cleanup();
    await render(createUser({}), { done: true, forfeitB: true });
    expect(screen.getByTestId("winnerNote").textContent).toMatch(
      /^Forfeit : team2/,
    );
    cleanup();
    await render(createUser({}), { done: true, scoreA: 3 });
    expect(screen.queryByTestId("winnerNote")).toBeNull();
  });

  it("parses the players", () => {
    expect(parsePlayers("9 Dupont\n\n#10 - Le Roy\n7\nno number")).toEqual([
      { number: 9, name: "Dupont" },
      { number: 10, name: "Le Roy" },
      { number: 7, name: "" },
    ]);
    expect(parsePlayers(undefined)).toEqual([]);
  });
});
