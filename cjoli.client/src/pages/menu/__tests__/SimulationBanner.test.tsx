import { act, fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createTourney,
  mockGetRanking,
  renderPageWithRoute,
} from "../../../__tests__/testUtils";
import { getTries, setTries } from "../../../services/triedScores";
import SimulationBanner from "../SimulationBanner";

describe("SimulationBanner", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    sessionStorage.clear();
  });

  it("is hidden with the real results", async () => {
    await renderPageWithRoute("123", <SimulationBanner />);
    expect(screen.queryByTestId("simulationBanner")).toBeNull();
  });

  it("stops the simulation", async () => {
    sessionStorage.setItem("useEstimate", "true");
    const get = mockGetRanking("123", createTourney({ id: 1 }));
    await renderPageWithRoute("123", <SimulationBanner />);
    await act(async () => {
      fireEvent.click(screen.getByText("Stop"));
    });
    expect(get).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem("useEstimate")).toBe("false");
    expect(screen.queryByTestId("simulationBanner")).toBeNull();
  });

  it("puts back the scores of the robot", async () => {
    sessionStorage.setItem("useEstimate", "true");
    setTries("123", { 1: { scoreA: 4, scoreB: 1 } });
    const get = mockGetRanking("123", createTourney({ id: 1 }));
    await renderPageWithRoute("123", <SimulationBanner />);
    await act(async () => {
      fireEvent.click(screen.getByText("Reset all"));
    });
    expect(get).toHaveBeenCalledTimes(1);
    expect(getTries("123")).toEqual({});
    expect(screen.queryByText("Reset all")).toBeNull();
    screen.getByTestId("simulationBanner");
  });
});
