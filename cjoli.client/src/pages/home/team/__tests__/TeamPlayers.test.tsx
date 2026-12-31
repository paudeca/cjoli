import { act, fireEvent, screen } from "@testing-library/react";
import { useEffect } from "react";
import { beforeEach, expect, it } from "vitest";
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
  mockPost,
  renderPage,
  reset,
} from "../../../../__tests__/testUtils";
import { useCJoli } from "../../../../hooks/useCJoli";
import { useUser } from "../../../../hooks/useUser";
import {
  MatchEvent,
  PlayerHistory,
  Ranking,
  Team,
  TeamPlayer,
  User,
} from "../../../../models";
import { getHistoryStats, getRoster } from "../../../match/matchSheet";
import TeamPlayers from "../TeamPlayers";

const team = {
  ...createTeam({ id: 1 }),
  datas: { penalty: 0, players: "9 Dupont\n7 Martin\n4 Petit" },
} as Team;

const events = (values: Partial<MatchEvent>[]) =>
  values.map((v, i) => ({ id: i + 1, minute: 0, ...v })) as MatchEvent[];

const roster = (values: Partial<TeamPlayer>[]) =>
  values.map((v, i) => ({
    id: i + 1,
    playerId: i + 11,
    isAbsent: false,
    ...v,
  })) as TeamPlayer[];

const render = async (
  home: MatchEvent[],
  away: MatchEvent[] = [],
  { user, players }: { user?: User; players?: TeamPlayer[] } = {},
) => {
  const match = { phaseId: 1, squadId: 1, time: "2026-12-27T10:00:00" };
  const ranking = createRanking({
    tourney: createTourney({
      id: 1,
      teams: [team, createTeam({ id: 2 })],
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
                    ...match,
                    id: 1,
                    positionIdA: 1,
                    positionIdB: 2,
                  }),
                  matchEvents: home,
                },
                {
                  ...createMatch({
                    ...match,
                    id: 2,
                    positionIdA: 2,
                    positionIdB: 1,
                  }),
                  matchEvents: away,
                },
              ],
            }),
          ],
        }),
      ],
    }),
  }) as Ranking;
  const Page = initPage(TeamPlayers, () => {
    const { loadRanking } = useCJoli();
    const { loadUser } = useUser();
    useEffect(() => {
      loadRanking(ranking);
      if (user) loadUser(user);
    }, [loadRanking, loadUser]);
  });
  await renderPage(<Page team={{ ...team, roster: players }} />);
};

const rows = () =>
  screen
    .getAllByTestId(/^player-/)
    .map((row) => [...row.children].map((c) => c.textContent).join("|"));

beforeEach(reset);

it("adds the events of the team, at home and away", async () => {
  await render(
    events([
      { type: "Start" },
      { type: "Goal", team: "A", player: 9, assist1: 7, assist2: 22 },
      // the other team has a 9 too
      { type: "Goal", team: "B", player: 9 },
      // no number: nobody
      { type: "Goal", team: "A" },
      { type: "Penalty", team: "A", player: 7 },
    ]),
    events([{ type: "Goal", team: "B", player: 9, assist1: 7 }]),
  );
  // number | name | points | goals | assists | penalties
  expect(rows()).toEqual([
    "9|Dupont|2|2|0|0",
    "7|Martin|2|0|2|1",
    "22|-|1|0|1|0",
    "4|Petit|0|0|0|0",
  ]);
  fireEvent.click(screen.getByText("Penalties"));
  expect(rows()[0]).toBe("7|Martin|2|0|2|1");
});

it("gives each number of a tourney to one player", () => {
  const players = roster([
    { name: "Usual", number: 9 },
    { name: "Changed", number: 5, tourneyNumber: 9 },
    { name: "Absent", number: 6, isAbsent: true },
    { name: "Left", number: 8, endDate: "2026-12-26" },
    { name: "Last day", number: 10, endDate: "2026-12-27" },
  ]);
  expect(
    getRoster({
      roster: players,
      players: "10 Guest\n6 Other",
      startTime: "2026-12-27T08:00:00",
    }).map(({ number, name }) => `${number} ${name}`),
  ).toEqual(["6 Other", "9 Changed", "10 Guest"]);
});

it("adds the tourneys by player, not by number", () => {
  const tourney = (values: Partial<PlayerHistory>) =>
    ({
      startTime: "2026-01-01T08:00:00",
      numbers: {},
      absents: [],
      events: [],
      ...values,
    }) as PlayerHistory;
  const goal = (player: number) =>
    events([{ type: "Goal", team: "A", player }]);
  const stats = getHistoryStats(
    roster([
      { name: "Dupont", number: 9 },
      { name: "Martin", number: 7, endDate: "2026-06-30" },
    ]),
    [
      tourney({ events: [...goal(9), ...goal(7)] }),
      // Dupont had the 12, the 9 was somebody else of this tourney only
      tourney({
        numbers: { 1: 12 },
        players: "9 Guest",
        events: [...goal(12), ...goal(9)],
      }),
      // Martin left
      tourney({ startTime: "2026-09-01T08:00:00", events: goal(7) }),
      tourney({ absents: [1], events: goal(9) }),
    ],
  );
  expect(stats.map(({ number, name, goals }) => [number, name, goals])).toEqual(
    [
      [7, "Martin", 1],
      [9, "Dupont", 2],
    ],
  );
});

it("only lets the admins choose who is present", async () => {
  const players = roster([{ name: "Durand", number: 9 }]);
  await render([], [], { players });
  expect(screen.queryByRole("checkbox")).toBeNull();
});

it("saves the players present at the tourney", async () => {
  const players = roster([
    { name: "Durand", number: 9 },
    { name: "Left", number: 8, endDate: "2000-01-01" },
  ]);
  await render([], [], {
    players,
    user: createUser({ role: "ADMIN" }) as User,
  });
  const [present, left] = screen.getAllByRole("checkbox");
  expect(present).toHaveProperty("checked", true);
  expect(left).toHaveProperty("disabled", true);
  const post = mockPost(
    "team/1/savePlayer",
    (player: TeamPlayer) => {
      expect(player.id).toBe(1);
      expect(player.isAbsent).toBe(true);
      return createRanking({ tourney: createTourney({ id: 1 }) });
    },
    "savePlayer",
  );
  await act(async () => fireEvent.click(present));
  expect(post).toHaveBeenCalled();
});
