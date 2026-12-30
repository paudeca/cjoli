import { toast } from "@heroui/react";
import { act, fireEvent, screen } from "@testing-library/react";
import { useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMatch,
  createPhase,
  createRanking,
  createSquad,
  createTourney,
  createUser,
  initPage,
  mockPost,
  renderPage,
  reset,
} from "../../../../__tests__/testUtils";
import axios from "axios"; // after testUtils, which mocks it
import { useCJoli } from "../../../../hooks/useCJoli";
import { useMatch } from "../../../../hooks/useMatch";
import { useUser } from "../../../../hooks/useUser";
import { Match, Ranking } from "../../../../models";
import MatchRow from "../MatchRow";

const render = async (match: Match, check: (data: Match) => Ranking) => {
  const post = mockPost<Match, Ranking>("uid/saveMatch", check, "saveMatch");
  const tourney = createTourney({
    id: 1,
    phases: [
      createPhase({
        id: 1,
        squads: [createSquad({ id: 1, matches: [match] })],
      }),
    ],
  });
  const Row = initPage(MatchRow, () => {
    const { loadRanking } = useCJoli();
    const { loadUser } = useUser();
    useEffect(() => {
      loadRanking(createRanking({ tourney }));
      loadUser(createUser({ role: "ADMIN" }));
    }, [loadRanking, loadUser]);
    return useMatch("uid");
  });
  await renderPage(
    <Routes>
      <Route
        path=":uid"
        element={<Row match={match} rowSpan={1} index={0} hasLocation />}
      />
    </Routes>,
    "/uid",
  );
  fireEvent.click(await screen.findByTestId("btn-m1"));
  const save = () =>
    act(async () => {
      fireEvent.click(screen.getByText("Save"));
    });
  const fill = (team: string, value: string) =>
    fireEvent.change(screen.getByTestId(`score${team}`), {
      target: { value },
    });
  return { post, save, fill };
};

const match = {
  ...createMatch({ id: 1, phaseId: 1, squadId: 1 }),
  estimate: { scoreA: 2, scoreB: 4 },
};

describe("Score entry", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    reset();
  });

  it("refuses an empty field", async () => {
    const { post, save, fill } = await render(match, () => {
      throw new Error("not saved");
    });
    fill("A", "3");
    fill("B", "");
    await save();
    expect(post).not.toHaveBeenCalled();
  });

  it("is ready again after a failure", async () => {
    // the build takes an "error" printed in the console for a real one
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { post, save, fill } = await render(match, () => {
      throw new Error("no network");
    });
    fill("A", "3");
    fill("B", "0");
    await save();
    expect(post).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("scoreA")).toHaveProperty("value", "3");
    screen.getByText("Save");
    vi.mocked(console.error).mockRestore();
  });

  it("says that a forecast comes too late", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(axios.isAxiosError).mockReturnValue(true);
    const danger = vi.spyOn(toast, "danger");
    const { save } = await render(match, () => {
      throw { response: { status: 409 } };
    });
    await save();
    expect(danger).toHaveBeenCalledWith(
      "Too late: the match has already started",
    );
    vi.mocked(console.error).mockRestore();
  });

  it("saves the score of the sheet during the match", async () => {
    let saved: Match | undefined;
    const live: Match = {
      ...match,
      matchEvents: [{ id: 1, type: "Goal", team: "B", minute: 1 }],
    };
    const { save } = await render(live, (data) => {
      saved = data;
      return createRanking({ tourney: createTourney({ id: 1 }) }) as Ranking;
    });
    await save();
    expect(saved).toMatchObject({ scoreA: 0, scoreB: 1 });
  });

  it("asks the winner of the shootout after a draw", async () => {
    let saved: Match | undefined;
    const { post, save } = await render({ ...match, shot: true }, (data) => {
      saved = data;
      return createRanking({ tourney: createTourney({ id: 1 }) }) as Ranking;
    });
    fireEvent.click(screen.getAllByRole("button", { name: /^\+1/ })[0]);
    expect(screen.queryByText("Who wins the shootout?")).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: /^\+1/ })[1]);
    screen.getByText("Who wins the shootout?");
    await save();
    expect(post).not.toHaveBeenCalled();
    fireEvent.click(document.querySelectorAll("[aria-pressed]")[1]);
    await save();
    expect(saved).toMatchObject({ scoreA: 1, scoreB: 2 });
    expect(screen.queryByTestId("scoreA")).toBeNull();
  });
});
