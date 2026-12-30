/* eslint-disable max-lines */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "@heroui/react";
import {
  createMatch,
  createPosition,
  createRank,
  createRanking,
  createTeam,
  createTourney,
  mockDelete,
  mockGetRanking,
  mockGetTeams,
  mockGetTourneys,
  mockGetUser,
  mockPost,
  renderPage,
  renderPageWithRoute,
  reset,
  setDesktop,
} from "../../__tests__/testUtils";
import SettingPage from "../SettingPage";
import { act, fireEvent, screen, within } from "@testing-library/react";
import axios from "axios";
import { Route, Routes } from "react-router-dom";
import MainPage from "../MainPage";
import { Tourney } from "../../models";

const UID = "123";
const TEAM = "team1";
const PHASE = "phase1";
const SQUAD = "squad1";
const POSITION = "position1";
const TEAM_ID = 1;
const PHASE_ID = 1;
const SQUAD_ID = 1;
const POSITION_ID = 1;
const MATCH_ID = 1;
const RANK_ID = 1;

const render = async ({
  tourney,
  check,
  init,
  del,
}: {
  tourney: Tourney;
  check?: (data: Tourney) => Tourney;
  init?: () => void;
  del?: { path: string; name: string };
}) => {
  mockGetUser({ role: "ADMIN" });
  mockGetTourneys(UID);
  mockGetRanking(UID, tourney);

  init && init();

  const mockAxios = del
    ? mockDelete<Tourney>(del.path, () => tourney, del.name)
    : mockPost<Tourney>(
        "tourney",
        check ? check : (data) => data,
        "saveTourney",
      );

  await renderPage(
    <Routes>
      <Route path="/" element={<MainPage />}>
        <Route path=":uid/setting" element={<SettingPage />} />
      </Route>
    </Routes>,
    `/${UID}/setting`,
  );

  screen.getByLabelText("Season");

  const open = async ({ btn, testId }: { btn?: string; testId?: string }) => {
    const btns = testId
      ? screen.getAllByTestId(testId)
      : screen.getAllByText(btn!);
    await act(() => {
      fireEvent.click(btns[0]);
    });
  };

  return {
    save: async () => {
      const btns = screen.getAllByText("Save");
      await act(() => {
        fireEvent.submit(btns[0]);
      });
      expect(mockAxios).toHaveBeenCalledTimes(1);
      screen.getByText("Tourney updated");
    },
    submit: async () => {
      const submit = screen.getByText("Submit");
      await act(async () => {
        fireEvent.submit(submit);
      });
      expect(mockAxios).toHaveBeenCalledTimes(1);
      screen.getByText("Tourney updated");
    },
    open,
    text: async ({
      label,
      value,
      btn,
      testId,
    }: {
      label?: string;
      value: string;
      btn?: string;
      testId?: string;
    }) => {
      btn && (await open({ btn }));
      const input = testId
        ? screen.getByTestId(testId)
        : screen.getByLabelText(label!);
      fireEvent.change(input, { target: { value } });
    },
    select: async (btn: string, value: string) => {
      await open({ btn });

      const input = screen.getByRole("combobox");
      fireEvent.change(input, { target: { value } });

      const items = screen.getAllByText(value);
      fireEvent.click(items[0]);
    },
    yes: async (btn: string) => {
      await open({ testId: btn });

      const yes = screen.getAllByText("Yes");
      await act(async () => {
        fireEvent.click(yes[0]);
      });
      expect(mockAxios).toHaveBeenCalledTimes(1);
    },
  };
};

const openTab = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

// the positions, matches and ranks are rendered when they are open
const openItems = () =>
  screen
    .queryAllByRole("button", { expanded: false })
    .forEach((b) => fireEvent.click(b));

const choose = (label: string, option: string | RegExp) => {
  fireEvent.keyDown(within(screen.getByRole("dialog")).getByLabelText(label), {
    key: "ArrowDown",
  });
  fireEvent.click(screen.getByRole("option", { name: option }));
};

const createFullTourney = () =>
  createTourney({
    id: 1,
    teams: [createTeam({ id: TEAM_ID })],
    phases: [
      {
        id: PHASE_ID,
        name: "phase1",
        squads: [
          {
            id: SQUAD_ID,
            name: "squad1",
            positions: [createPosition({ id: POSITION_ID, teamId: TEAM_ID })],
            matches: [
              createMatch({ id: MATCH_ID, time: "2026-12-27T10:00" }),
              createMatch({ id: 2, time: "2026-12-26T10:00" }),
            ],
            order: 0,
            type: "Ranking",
            isBracket: false,
            bracketSize: 0,
          },
        ],
        events: [],
      },
    ],
    ranks: [createRank({ id: RANK_ID })],
  });

const deleteItem = async (
  path: string,
  btn: string,
  tab = "Phases and matches",
) => {
  const { yes } = await render({
    tourney: createFullTourney(),
    del: {
      path,
      name: btn,
    },
  });

  openTab(tab);
  openItems();
  await yes(btn);
};

beforeEach(async () => {
  vi.resetAllMocks();
  reset();
  toast.clear();
  // a closed toast stays during its animation
  await vi.waitFor(() =>
    expect(toast.getQueue().visibleToasts).toHaveLength(0),
  );
});

// eslint-disable-next-line max-lines-per-function
describe("SettingPage", () => {
  it("render", async () => {
    mockGetRanking(UID);
    await renderPageWithRoute(UID, <SettingPage />);
    screen.getByLabelText("Season");
  });

  it("waiting", async () => {
    await renderPageWithRoute(UID, <SettingPage />);
    expect(screen.queryByLabelText("Season")).toBeNull();
  });

  it("desktop", async () => {
    setDesktop();
    mockGetRanking(UID);
    await renderPageWithRoute(UID, <SettingPage />);
    screen.getByLabelText("Season");
  });

  it("save", async () => {
    const tourney = createTourney({ id: 1 });
    const NAME = "newName";
    const { save, text } = await render({
      tourney,
      check: (tourney) => {
        expect(tourney.name).toBe(NAME);
        return tourney;
      },
    });
    await text({ label: "Name", value: NAME });

    await save();
  });

  // the server keeps the numbers for null, and erases them for ""
  it.each(["notif", null])("save keeps the alerts: %s", async (notif) => {
    const { save, text } = await render({
      tourney: {
        ...createTourney({ id: 1 }),
        whatsappNotif: notif as string,
      },
      check: (data) => {
        expect(data.whatsappNotif).toBe(notif);
        return data;
      },
    });
    const input = screen.getByLabelText("WhatsApp alerts");
    expect((input as HTMLInputElement).value).toBe(notif ?? "");
    await text({ label: "Season", value: "new season" });
    await save();
  });

  it("chooses the host club", async () => {
    const { save } = await render({
      tourney: createTourney({ id: 1 }),
      check: (tourney) => {
        expect(tourney.hostTeamId).toBe(5);
        return tourney;
      },
      init: () => mockGetTeams([createTeam({ id: 5, name: TEAM })]),
    });
    fireEvent.keyDown(await screen.findByLabelText("Host club"), {
      key: "ArrowDown",
    });
    fireEvent.click(screen.getByRole("option", { name: TEAM }));
    await save();
  });

  it("addTeam", async () => {
    const tourney = createTourney({ id: 1 });
    const { submit, select } = await render({
      tourney,
      check: (tourney) => {
        expect(tourney.teams[0].name).toBe(TEAM);
        return tourney;
      },
      init: () => {
        const teams = [createTeam({ id: 1, name: TEAM })];
        // for the host club, then for the new team
        mockGetTeams(teams);
        mockGetTeams(teams);
      },
    });

    openTab("Teams");
    await select("Add a team", TEAM);
    await submit();
  });

  it("addPhase", async () => {
    const tourney = createTourney({ id: 1 });
    const { submit, text } = await render({
      tourney,
      check: (tourney) => {
        expect(tourney.phases[0].name).toBe(PHASE);
        return tourney;
      },
    });

    openTab("Phases and matches");
    await text({ label: "Phase Name", value: PHASE, btn: "Add a phase" });

    await submit();
  });

  it("addSquad", async () => {
    const tourney = createTourney({
      id: 1,
      phases: [1, 2].map((i) => ({
        id: i,
        name: `phase${i}`,
        squads: [],
        events: [],
      })),
    });

    const { submit, text } = await render({
      tourney,
      check: (tourney) => {
        expect(tourney.phases[0].squads[0].name).toBe(SQUAD);
        return tourney;
      },
    });

    openTab("Phases and matches");
    await text({ label: "Squad Name", value: SQUAD, btn: "Add a squad" });

    await submit();
  });

  it("addPosition", async () => {
    const tourney = createTourney({
      id: 1,
      phases: [1, 2].map((i) => ({
        id: i,
        name: `phase${i}`,
        squads: [1, 2].map((j) => ({
          id: j,
          name: `squad${j}`,
          positions: [],
          matches: [],
          order: 0,
          type: "Ranking",
          isBracket: false,
          bracketSize: 0,
        })),
        events: [],
      })),
    });

    const { submit, text } = await render({
      tourney,
      check: (tourney) => {
        expect(tourney.phases[0].squads[0].positions[0].name).toBe(POSITION);
        tourney.phases[0].squads[0].positions[0].id = 1;
        return tourney;
      },
    });

    openTab("Phases and matches");
    await text({
      testId: "positionName",
      value: POSITION,
      btn: "Add a position",
    });

    await submit();
  });

  it("addMatch", async () => {
    const tourney = createFullTourney();
    tourney.phases[0].squads[0].positions = [
      { ...createPosition({ id: 1, teamId: TEAM_ID }), value: 1 },
      { ...createPosition({ id: 2 }), value: 2, name: "winner" },
    ];
    const { submit, open } = await render({
      tourney,
      check: (tourney) => {
        const match = tourney.phases[0].squads[0].matches[2];
        expect(match).toMatchObject({ positionA: 1, positionB: 2 });
        match.id = 3;
        return tourney;
      },
    });

    openTab("Phases and matches");
    await open({ btn: "Add a match" });
    await act(async () => fireEvent.submit(screen.getByText("Submit")));
    // the two teams are missing
    expect(screen.getAllByRole("alert")).toHaveLength(2);
    expect(axios.post).not.toHaveBeenCalled();
    choose("Team 1", /team1/);
    choose("Team 2", /winner/);
    await submit();
  });

  it("addRank", async () => {
    const { submit, open } = await render({
      tourney: { ...createFullTourney(), ranks: [] },
      check: (tourney) => {
        expect(tourney.ranks[0]).toMatchObject({
          order: 1,
          phaseId: PHASE_ID,
          squadId: SQUAD_ID,
          value: 1,
        });
        tourney.ranks[0].id = 1;
        return tourney;
      },
    });

    openTab("Final ranking");
    await open({ btn: "Add a rank" });
    choose("Phase", "phase1");
    choose("Squad", "squad1");
    choose("Place", "1");
    await submit();
  });

  it("deleteTourney", async () => {
    const { open } = await render({
      tourney: createFullTourney(),
      del: { path: `tourney/${UID}`, name: "removeTourney" },
    });
    await open({ testId: "deleteTourney" });
    const button = screen.getByRole("button", { name: "Delete" });
    expect(button).toHaveProperty("disabled", true);
    fireEvent.change(screen.getByLabelText(/^To confirm/), {
      target: { value: "name-1" },
    });
    await act(async () => fireEvent.click(button));
    expect(axios.delete).toHaveBeenCalledTimes(1);
  });

  it("deleteTeam", async () => {
    await deleteItem(`tourney/${UID}/teams/${TEAM_ID}`, "deleteTeam", "Teams");
  });

  it("deletePhase", async () => {
    await deleteItem(`tourney/${UID}/phases/${PHASE_ID}`, "deletePhase");
  });

  it("deleteSquad", async () => {
    await deleteItem(
      `tourney/${UID}/phases/${PHASE_ID}/squads/${SQUAD_ID}`,
      "deleteSquad",
    );
  });

  it("deletePosition", async () => {
    await deleteItem(
      `tourney/${UID}/phases/${PHASE_ID}/squads/${SQUAD_ID}/positions/${POSITION_ID}`,
      "deletePosition",
    );
  });

  it("deleteMatch", async () => {
    await deleteItem(
      // the oldest match is the first one
      `tourney/${UID}/phases/${PHASE_ID}/squads/${SQUAD_ID}/matches/2`,
      "deleteMatch",
    );
  });

  it("deleteRank", async () => {
    await deleteItem(
      `tourney/${UID}/ranks/${RANK_ID}`,
      "deleteRank",
      "Final ranking",
    );
  });
});

describe("SettingPage data", () => {
  it("keeps the values of a closed match", async () => {
    const { save } = await render({
      tourney: createFullTourney(),
      check: (tourney) => {
        const { matches } = tourney.phases[0].squads[0];
        expect(matches.map((m) => m.location)).toEqual([undefined, "Rink"]);
        return tourney;
      },
    });
    openTab("Phases and matches");
    const match = screen.getAllByText(/10:00/)[0];
    fireEvent.click(match);
    fireEvent.change(screen.getByLabelText("Location"), {
      target: { value: "Rink" },
    });
    fireEvent.click(match);
    expect(screen.queryByLabelText("Location")).toBeNull();
    fireEvent.click(match);
    expect(screen.getByLabelText<HTMLInputElement>("Location").value).toBe(
      "Rink",
    );
    fireEvent.click(match);
    await save();
  });

  it("never saves a rank without position", async () => {
    const tourney = createFullTourney();
    tourney.ranks[0] = { ...tourney.ranks[0], order: 1, phaseId: 0, value: 4 };
    const { save } = await render({
      tourney,
      check: (tourney) => {
        expect(tourney.ranks[0]).toMatchObject({
          phaseId: PHASE_ID,
          squadId: SQUAD_ID,
          value: 1,
        });
        return tourney;
      },
    });
    openTab("Final ranking");
    fireEvent.click(screen.getByText(/^1 - /));
    for (const [label, option] of [
      ["Phase", "phase1"],
      ["Squad", "squad1"],
    ]) {
      fireEvent.keyDown(screen.getByLabelText(label), { key: "ArrowDown" });
      fireEvent.click(screen.getByRole("option", { name: option }));
    }
    await save();
  });

  it("does not save the tourney with a team", async () => {
    await render({
      tourney: createFullTourney(),
      del: { path: "unused", name: "unused" },
    });
    const post = vi.mocked(axios.post);
    post.mockResolvedValue({ data: createRanking({}) });
    openTab("Teams");
    fireEvent.click(screen.getByText(TEAM));
    await act(async () => {
      fireEvent.submit(screen.getByText("Submit"));
    });
    expect(post.mock.calls.map(([url]) => url)).not.toContainEqual(
      expect.stringMatching(/tourney$/),
    );
  });

  it("keeps what is typed when a phase is added", async () => {
    const { text, submit } = await render({
      tourney: createFullTourney(),
      check: (tourney) => {
        expect(tourney.name).toBe("typed");
        expect(tourney.phases.map((p) => p.name)).toEqual(["phase1", PHASE]);
        return tourney;
      },
    });
    await text({ label: "Name", value: "typed" });
    openTab("Phases and matches");
    await text({ label: "Phase Name", value: PHASE, btn: "Add a phase" });
    await submit();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("warns before leaving with changes", async () => {
    const { text } = await render({ tourney: createFullTourney() });
    expect(screen.queryByText("Changes not saved")).toBeNull();
    await text({ label: "Name", value: "typed" });
    screen.getByText("Changes not saved");
    await act(async () =>
      fireEvent.click(document.querySelector(`a[href="/${UID}/gallery"]`)!),
    );
    await screen.findByText("Leave without saving");
    await act(async () => fireEvent.click(screen.getByText("Stay")));
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("typed");
  });

  it("shows a hidden tourney", async () => {
    await render({
      tourney: {
        ...createFullTourney(),
        displayTime: "9999-12-31T00:00:00" as never,
      },
      check: (tourney) => {
        expect(tourney.displayTime).toBeUndefined();
        return tourney;
      },
    });
    await act(async () =>
      fireEvent.click(screen.getByText("Show it to everybody")),
    );
    expect(axios.post).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Show it to everybody")).toBeNull();
  });
});
