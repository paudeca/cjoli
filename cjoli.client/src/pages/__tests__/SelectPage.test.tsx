import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  renderPage,
  createTourney,
  createUser,
  initPage,
  mockGetTeams,
} from "../../__tests__/testUtils";
import SelectPage from "../SelectPage";
import { useCJoli } from "../../hooks/useCJoli";
import { useEffect } from "react";
import dayjs from "dayjs";
import { Route, Routes } from "react-router-dom";
import { useUser } from "../../hooks/useUser";
import axios from "axios";

describe("SelectPage", () => {
  it("render", async () => {
    const tourneys = [
      createTourney({ id: 1 }),
      createTourney({
        id: 2,
        startTime: dayjs().add(1, "days").toDate(),
        endTime: dayjs().add(2, "days").toDate(),
      }),
      createTourney({
        id: 3,
        startTime: dayjs().add(-1, "days").toDate(),
        endTime: dayjs().add(1, "days").toDate(),
      }),
      createTourney({
        id: 4,
        startTime: dayjs().add(3, "days").toDate(),
        endTime: dayjs().add(4, "days").toDate(),
      }),
      createTourney({
        id: 5,
        startTime: dayjs().add(2, "days").toDate(),
        endTime: dayjs().add(3, "days").toDate(),
      }),
    ];

    const InitSelectPage = initPage(SelectPage, () => {
      const { loadTourneys } = useCJoli();
      useEffect(() => {
        loadTourneys(tourneys);
      }, [loadTourneys]);
    });

    mockGetTeams([]);

    await renderPage(<InitSelectPage />);

    const t2 = screen.getByText("name-2");
    const t4 = screen.getByText("name-4");
    const t5 = screen.getByText("name-5");

    //check order of tourney in future
    expect(t2.compareDocumentPosition(t5)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(t5.compareDocumentPosition(t4)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("selectTourney", async () => {
    const tourneys = [createTourney({ id: 1 })];

    const InitSelectPage = initPage(SelectPage, () => {
      const { loadTourneys } = useCJoli();
      useEffect(() => {
        loadTourneys(tourneys);
      }, [loadTourneys]);
    });

    mockGetTeams([]);

    await renderPage(
      <Routes>
        <Route path="" element={<InitSelectPage />} />
        <Route path="uid-1" element={<div>uid-1</div>} />
      </Routes>,
    );
    const div = screen.getByText("name-1");
    fireEvent.click(div);
    await screen.findByText("uid-1");
  });

  it("addTourney", async () => {
    const tourneys = [createTourney({ id: 1 })];
    const user = createUser({ role: "ADMIN" });

    const post = vi.mocked(axios.post).mockResolvedValue({ data: {} });

    const InitSelectPage = initPage(SelectPage, () => {
      const { loadTourneys } = useCJoli();
      const { loadUser } = useUser();

      useEffect(() => {
        loadTourneys(tourneys);
        user && loadUser(user);
      }, [loadTourneys, loadUser]);
    });

    mockGetTeams([]);

    await renderPage(
      <Routes>
        <Route path="" element={<InitSelectPage />} />
        <Route path=":uid/setting" element={<div>settings</div>} />
      </Routes>,
    );

    const btn = screen.getByText("New Tourney");
    fireEvent.click(btn);

    const fill = (label: string, value: string) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    const submit = () =>
      act(async () => {
        fireEvent.click(screen.getByText("Submit"));
      });
    fill("Name", "Été Cholet – U11");
    // neither a day nor a Tournify link
    await submit();
    expect(post).not.toHaveBeenCalled();
    fill("First day", "2027-01-09");
    await submit();
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0][1]).toMatchObject({
      uid: "etecholetu11",
      startTime: "2027-01-09T00:00:00",
      endTime: "2027-01-09T23:59:00",
      displayTime: "9999-12-31T00:00:00",
    });
    await screen.findByText("settings");
  });
});
