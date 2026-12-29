import { act, fireEvent, screen } from "@testing-library/react";
import { useEffect } from "react";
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
      createPhase({ id: 1, squads: [createSquad({ id: 1, matches: [match] })] }),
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
  await renderPage(<Row match={match} rowSpan={1} index={0} hasLocation />);
  const save = () =>
    act(async () => {
      fireEvent.click(screen.getByTestId("btn-m1"));
    });
  const fill = (team: string, value: string) =>
    fireEvent.change(screen.getByTestId(`m1.score${team}`), {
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

  it("refuses an empty field, which shows no forecast", async () => {
    const { post, save, fill } = await render(match, () => {
      throw new Error("not saved");
    });
    expect(screen.queryByPlaceholderText("2")).toBeNull();
    await save();
    fill("A", "3");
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
    expect(screen.getByTestId("btn-m1")).toHaveProperty("disabled", false);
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
});
