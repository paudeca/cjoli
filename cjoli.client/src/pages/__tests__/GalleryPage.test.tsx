import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import WS from "jest-websocket-mock";
import { useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRanking,
  createUser,
  initPage,
  renderPage,
} from "../../__tests__/testUtils";
// after testUtils, which mocks it
import axios from "axios";
import { useUser } from "../../hooks/useUser";
import { Message, Ranking } from "../../models";
import GalleryPage from "../GalleryPage";

// jsdom does not scroll: the end of the list is visible at once
vi.stubGlobal(
  "IntersectionObserver",
  class {
    constructor(private callback: (entries: object[]) => void) {}
    observe() {
      this.callback([{ isIntersecting: true }]);
    }
    disconnect() {}
  },
);
Element.prototype.scrollIntoView = vi.fn();

const photo = (id: number, time: string) =>
  ({
    id,
    time,
    mediaUrl: `photo-${id}`,
    thumbUrl: `small-${id}`,
  }) as unknown as Message;

const get = vi.mocked(axios.get);
const post = vi.mocked(axios.post);

const mockGallery = (...pages: Message[][]) => {
  const answer = get.getMockImplementation()!;
  get.mockImplementation(async (url, config) => {
    const page = url.match(/gallery\/(\d+)/)?.[1];
    if (!page) return answer(url, config);
    const total = pages.flat().length;
    return {
      data: {
        page: +page,
        pageSize: pages[0].length,
        total,
        totalWaiting: total,
        messages: pages[+page],
      },
    };
  });
};

const renderGallery = (path: string, page = <GalleryPage />) =>
  renderPage(
    <Routes>
      <Route path="/:uid/gallery/:mode?" element={page} />
    </Routes>,
    path,
  );

describe("GalleryPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    get.mockResolvedValue({ data: createRanking({}) as Ranking });
    post.mockResolvedValue({ data: undefined });
  });
  afterEach(() => {
    WS.clean();
  });

  it("loads the next pages, by day", async () => {
    mockGallery(
      [photo(3, "2027-01-03T10:00:00"), photo(2, "2027-01-03T09:00:00")],
      [photo(1, "2027-01-02T10:00:00")],
    );
    await renderGallery("/123/gallery");
    await waitFor(() =>
      expect(screen.getAllByLabelText("Enlarge the photo")).toHaveLength(3),
    );
    expect(screen.getAllByRole("heading").map((h) => h.textContent)).toEqual([
      "Sunday January 3, 2027",
      "Saturday January 2, 2027",
    ]);
  });

  it("puts a removed photo back in the gallery", async () => {
    mockGallery([photo(8, "2027-01-03T10:00:00")]);
    const Page = initPage(GalleryPage, () => {
      const { loadUser } = useUser();
      useEffect(() => {
        loadUser(createUser({ role: "ADMIN" }));
      }, [loadUser]);
    });
    await renderGallery("/123/gallery/hidden", <Page />);
    fireEvent.click(await screen.findByText("Put back in the gallery"));
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith(
        expect.stringMatching(/123\/messages\/publish$/),
        [8],
      ),
    );
    expect(get.mock.calls.map(([url]) => url)).toContainEqual(
      expect.stringMatching(/gallery\/0\?hidden=true$/),
    );
  });

  it("reports a photo after a confirmation", async () => {
    mockGallery([photo(8, "2027-01-03T10:00:00")]);
    await renderGallery("/123/gallery");
    fireEvent.click(await screen.findByLabelText("Enlarge the photo"));
    screen.getByText("1 of 1");
    fireEvent.click(screen.getByText("Report"));
    expect(post).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByText("Yes"));
    });
    expect(post.mock.calls[0][0]).toMatch(/123\/gallery\/8\/report$/);
    expect(screen.queryByText("1 of 1")).toBeNull();
  });
});
