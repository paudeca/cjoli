import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderPage } from "../../__tests__/testUtils";
import AppPage from "../AppPage";

const setDevice = (userAgent: string) =>
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);

describe("AppPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("links to the app on Android", async () => {
    setDevice("Mozilla/5.0 (Linux; Android 16; Pixel 8a)");
    await renderPage(<AppPage />);
    expect(
      screen.getByRole("link", { name: /download/i }).getAttribute("href"),
    ).toMatch(/^https:.*\.apk$/);
  });

  it.each([
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
  ])("has no link on %s", async (userAgent) => {
    setDevice(userAgent);
    await renderPage(<AppPage />);
    expect(screen.queryByRole("link", { name: /download/i })).toBeNull();
  });
});
