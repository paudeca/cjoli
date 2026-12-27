import { fireEvent, screen } from "@testing-library/react";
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
  initPage,
  renderPage,
  reset,
} from "../../../../__tests__/testUtils";
import { useCJoli } from "../../../../hooks/useCJoli";
import { MatchEvent, Ranking, Team } from "../../../../models";
import TeamPlayers from "../TeamPlayers";

const team = {
  ...createTeam({ id: 1 }),
  datas: { penalty: 0, players: "9 Dupont\n7 Martin\n4 Petit" },
} as Team;

const events = (values: Partial<MatchEvent>[]) =>
  values.map((v, i) => ({ id: i + 1, minute: 0, ...v })) as MatchEvent[];

const render = async (home: MatchEvent[], away: MatchEvent[] = []) => {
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
    useEffect(() => {
      loadRanking(ranking);
    }, [loadRanking]);
  });
  await renderPage(<Page team={team} />);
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
  // number | name | goals | assists | points | penalties
  expect(rows()).toEqual([
    "9|Dupont|2|0|2|0",
    "7|Martin|0|2|2|1",
    "22|-|0|1|1|0",
    "4|Petit|0|0|0|0",
  ]);
  fireEvent.click(screen.getByText("Penalties"));
  expect(rows()[0]).toBe("7|Martin|0|2|2|1");
});
