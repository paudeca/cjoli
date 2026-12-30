import { beforeEach, describe, it, vi, expect, Mock, afterEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import {
  createMatch,
  createTeam,
  createTourney,
  mockGetRanking,
  mockGetTeams,
  mockGetTourneys,
  mockGetUser,
  renderPage,
  reset,
} from "../../__tests__/testUtils";
import MainPage from "../MainPage";
import { Link, Route, Routes } from "react-router-dom";
import { ReactNode } from "react";
import { Team } from "../../models";
import HomePage from "../HomePage";
import dayjs from "dayjs";
import WS from "jest-websocket-mock";

const url = import.meta.env.VITE_API_WS;

const mockNavigate = vi.fn();
vi.mock("react-router-dom", async (init) => {
  const mod = await init<typeof import("react-router-dom")>();
  return {
    ...mod,
    useNavigate: () => mockNavigate,
  };
});

const renderMainPage = async ({
  uid,
  element,
  page,
  call,
}: {
  uid: string;
  element?: ReactNode;
  page?: ReactNode;
  call?: () => Mock;
}) => {
  const calls = [
    () =>
      mockGetUser({
        configs: [
          {
            favoriteTeamId: 1,
            tourneyId: 1,
            useCustomEstimate: false,
            isAdmin: false,
            filteredTeamId: 0,
          },
        ],
      }),
    () => mockGetTourneys(uid),
  ];
  if (call) calls.push(call);
  // the clubs, to find the logo of the tourney
  calls.push(() =>
    mockGetTeams([
      createTeam({ id: 1, name: "Rouen", logo: "/rouen.png" }),
      {
        ...createTeam({ id: 2, name: "Cholet", logo: "/cholet.png" }),
        primaryColor: "#252021",
        secondaryColor: "#eb2a2f",
      },
    ]),
  );
  const gets = calls.map((c) => c());
  const get = gets[0];

  await renderPage(
    <Routes>
      <Route path="/" element={element ?? <MainPage />}>
        <Route path=":uid" element={page ?? <div>content</div>} />
      </Route>
    </Routes>,
    `/${uid}`,
  );

  return {
    check: () => {
      expect(get).toBeCalledTimes(calls.length);
    },
  };
};

describe("MainPage", async () => {
  beforeEach(() => {
    vi.resetAllMocks();
    reset();
  });
  afterEach(() => {
    WS.clean();
  });
  it("render", async () => {
    const uid = "123";
    const { check } = await renderMainPage({ uid });
    screen.getByText("content");
    check();
  });

  it("countUser", async () => {
    const uid = "123";
    const count = 12;
    const server = new WS(`${url}/server/ws`, { jsonProtocol: true });

    const { check } = await renderMainPage({
      uid,
      element: <MainPage />,
    });
    screen.getByText("content");
    await server.connected;

    server.send({ type: "users", value: count });

    // received while the menu is closed
    fireEvent.click(screen.getAllByText("Menu")[0]);
    const countUser = await screen.findByTestId("countUser");
    expect(countUser.textContent).toBe(`${count} online`);

    server.close();
    check();
  });

  it("favoriteBlack", async () => {
    const uid = "123";
    const { check } = await renderMainPage({
      uid,
      page: <HomePage />,
      call: () =>
        mockGetRanking(
          uid,
          createTourney({
            id: 1,
            teams: [createTeam({ id: 1 })],
          }),
        ),
    });
    check();
  });

  it("shows the logo of the tourney, not of the favorite team", async () => {
    const uid = "123";
    await renderMainPage({
      uid,
      page: <HomePage />,
      call: () =>
        mockGetRanking(uid, {
          ...createTourney({
            id: 1,
            teams: [createTeam({ id: 1, name: "Rouen", logo: "/rouen.png" })],
          }),
          name: "Cholet 2027",
        }),
    });
    const home = screen.getAllByRole("button", { name: "Home" })[0];
    await waitFor(() =>
      expect(
        [...home.querySelectorAll("img")].map((i) => i.getAttribute("src")),
      ).toEqual(["/logo.svg", "/cholet.png"]),
    );
  });

  it.each([
    ["Cholet 2027", undefined, "#eb2a2f"],
    ["Cholet 2027", { secondaryColor: "#0000ff" }, "#0000ff"],
    ["NordCup 2027", undefined, "#952721"],
  ])(
    "uses the colors of the favorite team, else of the host: %s %o",
    async (name, favorite, color) => {
      const uid = "123";
      // the favorite team of the user is 1
      const team = favorite
        ? { ...createTeam({ id: 1 }), ...favorite }
        : createTeam({ id: 3 });
      await renderMainPage({
        uid,
        page: <HomePage />,
        call: () =>
          mockGetRanking(uid, {
            ...createTourney({ id: 1, teams: [team] }),
            name,
          }),
      });
      await waitFor(() =>
        expect(
          document.documentElement.style.getPropertyValue("--cj-secondary"),
        ).toBe(color),
      );
    },
  );

  it("favoriteWhite", async () => {
    const uid = "123";
    const { check } = await renderMainPage({
      uid,
      page: (
        <>
          <HomePage />
          <Link to="/">List</Link>
        </>
      ),
      call: () =>
        mockGetRanking(
          uid,
          createTourney({
            id: 1,
            teams: [
              {
                id: 1,
                primaryColor: "#ffffff",
                secondaryColor: "#000000",
              } as Team,
            ],
          }),
        ),
    });
    check();

    const getColor = () =>
      document.documentElement.style.getPropertyValue("--cj-secondary");
    expect(getColor()).toBe("#000000");
    // the list of the tourneys keeps the colors of CJoli
    fireEvent.click(screen.getByText("List"));
    expect(getColor()).toBe("#952721");
  });

  it("nextMatch", async () => {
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
                createMatch({ time: dayjs().toDate() }),
                createMatch({ time: dayjs().add(2, "hour").toDate() }),
                createMatch({ time: dayjs().add(1, "hour").toDate() }),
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
    });

    const { check } = await renderMainPage({
      uid,
      page: <HomePage />,
      call: () => mockGetRanking(uid, tourney),
    });
    check();
  });

  it("menu", async () => {
    const { check } = await renderMainPage({ uid: "123" });
    // in the header and in the bottom bar
    // no favorite team in this tourney: the choice of the team
    const links = screen.getAllByText("My team");
    expect(links.map((l) => l.closest("a")!.getAttribute("href"))).toEqual([
      "/123/team",
      "/123/team",
    ]);
    // only in the complete menu
    expect(screen.queryByText("Assistant")).toBeNull();
    fireEvent.click(screen.getAllByText("Menu")[0]);
    await screen.findByText("The tourney");
    screen.getByText("Assistant");
    screen.getByText("Cast");
    screen.getByText("All the tourneys");
    // nobody made a forecast
    expect(screen.queryByText("Forecasts")).toBeNull();
    check();
  });
});
