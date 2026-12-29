import { act, fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createTourney,
  mockGetRanking,
  renderPageWithRoute,
} from "../../../__tests__/testUtils";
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
});
