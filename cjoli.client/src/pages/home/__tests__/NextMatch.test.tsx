import { fireEvent, screen, waitFor } from "@testing-library/react";
import dayjs from "dayjs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMatch,
  createPhase,
  createPosition,
  createSquad,
  createTeam,
  createTourney,
  mockGetRanking,
  renderPageWithRoute,
} from "../../../__tests__/testUtils";
import { FavoriteButton } from "../../../components/TeamName";
import { EventPhase, Match } from "../../../models";
import HomePage from "../../HomePage";

const UID = "123";
const MY_TEAM = 1;

const at = (minutes: number) =>
  dayjs().add(minutes, "minute").format("YYYY-MM-DDTHH:mm:ss");

// the position of a team has the id of the team
const match = (
  id: number,
  minutes: number,
  [positionIdA, positionIdB]: [number, number],
) => ({
  ...createMatch({ id, squadId: 1, phaseId: 1, positionIdA, positionIdB }),
  time: at(minutes),
  location: `rink${id}`,
});

const render = async (
  matches: Match[],
  { favorite = MY_TEAM, events = [] as EventPhase[] } = {},
) => {
  vi.mocked(localStorage.getItem).mockImplementation((key) =>
    key == "favoriteTeamId" ? `${favorite}` : null,
  );
  const ids = [1, 2, 3];
  mockGetRanking(
    UID,
    createTourney({
      id: 1,
      teams: ids.map((id) => createTeam({ id })),
      phases: [
        {
          ...createPhase({
            id: 1,
            squads: [
              createSquad({
                id: 1,
                positions: ids.map((id) => createPosition({ id, teamId: id })),
                matches,
              }),
            ],
          }),
          events,
        },
      ],
    }),
  );
  await renderPageWithRoute(
    UID,
    <>
      <HomePage />
      <FavoriteButton team={createTeam({ id: MY_TEAM })} />
    </>,
  );
  return screen.queryByTestId("nextMatch")?.textContent;
};

describe("NextMatch", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("shows the first match to play of my team", async () => {
    const text = await render([
      match(1, 180, [3, MY_TEAM]),
      { ...match(2, -30, [MY_TEAM, 2]), done: true },
      match(3, 60, [2, 3]),
      match(4, 120, [MY_TEAM, 2]),
    ]);
    expect(text).toContain("rink4");
    expect(text).toContain("squad1");
  });

  it("keeps a late match, not one never scored", async () => {
    expect(
      await render([
        match(1, -90, [MY_TEAM, 2]),
        match(2, -30, [MY_TEAM, 3]),
        match(3, 60, [MY_TEAM, 2]),
      ]),
    ).toContain("rink2");
  });

  it("shows a friendly match", async () => {
    const friendly = {
      id: 9,
      eventType: "Friendly",
      name: "",
      time: at(30),
      positionIds: [2, MY_TEAM],
      squadIds: [],
    } as EventPhase;
    expect(
      await render([match(1, 60, [MY_TEAM, 3])], { events: [friendly] }),
    ).toContain("Friendly");
  });

  it("tells when the next match is not known yet", async () => {
    expect(await render([match(1, 60, [2, 3])])).toContain("Not known yet");
  });

  it("shows the last match of my team with its score", async () => {
    const done = (id: number, minutes: number, teams: [number, number]) => ({
      ...match(id, minutes, teams),
      done: true,
      scoreA: 7,
      scoreB: id,
    });
    // no match to play left
    expect(
      await render([
        done(1, -60, [MY_TEAM, 2]),
        done(4, -120, [3, MY_TEAM]),
        done(5, -30, [2, 3]),
      ]),
    ).toBeUndefined();
    const text = screen.getByTestId("lastMatch").textContent;
    expect(text).toContain("rink1");
    expect(text).toMatch(/7.*1$/);
    const link = screen.getByRole("link", { name: "Last match of my team" });
    expect(link.getAttribute("href")).toMatch(/\/match\/1$/);
  });

  it("has no last match before the first score", async () => {
    await render([match(1, 60, [MY_TEAM, 2])]);
    expect(screen.queryByTestId("lastMatch")).toBeNull();
  });

  it("follows the star of a visitor without an account", async () => {
    await render([match(1, 60, [MY_TEAM, 2])], { favorite: 0 });
    vi.mocked(localStorage.setItem).mockImplementation((key, value) =>
      vi
        .mocked(localStorage.getItem)
        .mockImplementation((k) => (k == key ? value : null)),
    );
    fireEvent.click(screen.getAllByRole("button", { name: /favorite/i })[0]);
    await waitFor(() => screen.getByTestId("nextMatch"));
    screen.getAllByRole("button", { name: /favorite/i, pressed: true });
  });

  it.each([0, 99])(
    "is hidden when the favorite team is %s",
    async (favorite) => {
      expect(
        await render([match(1, 60, [MY_TEAM, 2])], { favorite }),
      ).toBeUndefined();
    },
  );
});
