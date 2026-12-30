import { act, fireEvent, screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createTeam,
  createTourney,
  renderPage,
} from "../../../__tests__/testUtils";
import axios from "axios";
import { SettingProvider } from "../../../contexts/SettingContext";
import { Tourney } from "../../../models";
import LinksSetting from "../LinksSetting";

const render = (tourney: Partial<Tourney> = {}) => {
  const Page = () => (
    <SettingProvider
      tourney={
        {
          ...createTourney({ id: 1, teams: [createTeam({ id: 5 })] }),
          ...tourney,
        } as Tourney
      }
      register={vi.fn()}
      setValue={vi.fn()}
      control={{} as never}
      save={vi.fn()}
      saveBefore={vi.fn()}
    >
      <LinksSetting />
    </SettingProvider>
  );
  return renderPage(
    <Routes>
      <Route path="/:uid/setting" element={<Page />} />
    </Routes>,
    "/uid/setting",
  );
};

describe("LinksSetting", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(axios.get).mockResolvedValue({
      data: [{ id: 1, token: "TABLE" }],
    });
  });

  it("creates the link of a team", async () => {
    const post = vi.mocked(axios.post).mockResolvedValue({
      data: [
        { id: 1, token: "TABLE" },
        { id: 2, token: "TEAM", teamId: 5 },
      ],
    });
    await render();
    const table = await screen.findByLabelText(/^Link Scoring table/);
    expect(table).toHaveProperty(
      "value",
      `${window.location.origin}/uid/#link=TABLE`,
    );
    await act(async () =>
      fireEvent.click(screen.getByLabelText("Create the link team5")),
    );
    expect(post).toHaveBeenCalledWith(
      expect.stringContaining("/uid/links?teamId=5"),
    );
    expect(await screen.findByLabelText("Link team5")).toHaveProperty(
      "value",
      `${window.location.origin}/uid/team/5#link=TEAM`,
    );
  });

  it("not with Tournify", async () => {
    await render({ tournify: "id" });
    screen.getByText(/the scores come from Tournify/);
    expect(axios.get).not.toHaveBeenCalled();
  });
});
