import { act, fireEvent, screen } from "@testing-library/react";
import dayjs from "dayjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMatch,
  createPhase,
  createSquad,
  createTourney,
  mockGetRanking,
  renderPage,
} from "../../__tests__/testUtils";
import HomePage from "../HomePage";
import { Link, Route, Routes } from "react-router-dom";
import { Tourney } from "../../models";
import WS from "jest-websocket-mock";

const url = import.meta.env.VITE_API_WS;

const renderHomePage = async ({
  uid,
  phaseId,
  path,
  initialPath,
  tourney,
}: {
  uid: string;
  phaseId: number;
  path: string;
  initialPath: string;
  tourney?: Tourney;
}) => {
  const get = mockGetRanking(
    uid,
    tourney ??
      createTourney({
        id: 1,
        phases: [{ id: phaseId, name: "phase1", squads: [], events: [] }],
      }),
  );
  await renderPage(
    <Routes>
      <Route path={path} element={<HomePage />} />
    </Routes>,
    initialPath,
  );
  expect(get).toHaveBeenCalledTimes(1);
  screen.getByTestId("ranking");
  screen.getByTestId("matches");
  return { get };
};

describe("HomePage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });
  afterEach(() => {
    WS.clean();
  });

  it("render", async () => {
    const uid = "123";
    const phaseId = 1;
    await renderHomePage({
      uid,
      phaseId,
      path: "/:uid",
      initialPath: `/${uid}`,
    });
  });

  it("renderPhase", async () => {
    const uid = "123";
    const phaseId = 1;
    await renderHomePage({
      uid,
      phaseId,
      path: "/:uid/:phaseId",
      initialPath: `/${uid}/${phaseId}`,
    });
  });

  it("opens the phase being played", async () => {
    const phase = (id: number, done: boolean) => ({
      ...createPhase({
        id,
        squads: [
          createSquad({
            id,
            matches: [
              createMatch({
                id,
                phaseId: id,
                squadId: id,
                done,
                time: dayjs().add(id, "hour").toDate(),
              }),
            ],
          }),
        ],
      }),
      name: `phase${id}`,
    });
    mockGetRanking(
      "123",
      createTourney({ id: 1, phases: [phase(1, true), phase(2, false)] }),
    );
    await renderPage(
      <Routes>
        <Route path="/:uid" element={<HomePage />} />
        <Route path="/:uid/phase/:phaseId" element={<HomePage />} />
      </Routes>,
      "/123",
    );
    const selected = () =>
      screen.getAllByRole("button", { current: true })[0].textContent;
    expect(selected()).toBe("phase2");
    await act(async () => fireEvent.click(screen.getByText("phase1")));
    expect(selected()).toBe("phase1");
  });

  it("shows the page at once on the way back, to keep its scroll", async () => {
    mockGetRanking("123", {
      ...createTourney({ id: 1, phases: [createPhase({ id: 1 })] }),
      uid: "123",
    });
    await renderPage(
      <Routes>
        <Route
          path="/:uid"
          element={
            <>
              <Link to="/123/match">match</Link>
              <HomePage />
            </>
          }
        />
        <Route path="/:uid/match" element={<Link to="/123">back</Link>} />
      </Routes>,
      "/123",
    );
    fireEvent.click(screen.getByText("match"));
    fireEvent.click(screen.getByText("back"));
    screen.getByTestId("matches");
  });

  it("refresh", async () => {
    const uid = "123";
    const phaseId = 1;
    const server = new WS(`${url}/server/ws`, { jsonProtocol: true });

    const { get } = await renderHomePage({
      uid,
      phaseId,
      path: "/:uid",
      initialPath: `/${uid}`,
    });

    await server.connected;

    server.send({ type: "updateRanking" });
    expect(get).toHaveBeenCalledTimes(2);

    server.close();
  });

  it("ranking", async () => {
    const uid = "123";
    const phaseId = 1;

    const tourney = createTourney({
      id: 1,
      phases: [
        {
          id: phaseId,
          name: "phase1",
          squads: [
            {
              id: 1,
              name: "squad1",
              positions: [],
              matches: [
                {
                  ...createMatch({ done: true, positionIdA: 1 }),
                  scoreA: 1,
                  matchType: "Final",
                },
              ],
              order: 0,
              type: "Bracket",
              isBracket: false,
              bracketSize: 0,
            },
          ],
          events: [],
        },
      ],
      ranks: [1, 2].map((value) => ({
        id: value,
        order: value,
        value,
        squadId: 1,
        phaseId,
        teamId: 0,
      })),
    });

    await renderHomePage({
      uid,
      phaseId,
      path: "/:uid",
      initialPath: `/${uid}`,
      tourney,
    });
    screen.getByTestId("rank");
    screen.getByText("🏆");
  });
});
