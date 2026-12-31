import { fireEvent, screen, waitFor } from "@testing-library/react";
import dayjs from "dayjs";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createTourney,
  createUser,
  mockGetRanking,
  renderPageWithRoute,
} from "../../../__tests__/testUtils";
import { useUser } from "../../../hooks/useUser";
import { saveAnnouncement } from "../../../services/settingService";
import HomePage from "../../HomePage";

vi.mock("../../../services/settingService", async (load) => ({
  ...(await load<object>()),
  getToDo: vi.fn(async () => ({ waitingPhotos: 0 })),
  saveAnnouncement: vi.fn(async () => {}),
}));

const UID = "123";
const TEXT = "Prizes at 4 pm";

const render = async (tourney: object, isAdmin = false) => {
  mockGetRanking(UID, {
    ...createTourney({ id: 1 }),
    endTime: dayjs().toDate(),
    ...tourney,
  });
  const Page = () => {
    const { loadUser } = useUser();
    useEffect(() => {
      isAdmin && loadUser(createUser({ role: "ADMIN" }));
    }, [loadUser]);
    return <HomePage />;
  };
  await renderPageWithRoute(UID, <Page />);
};

describe("Announcement", () => {
  beforeEach(() => {
    vi.mocked(saveAnnouncement).mockClear();
  });

  it("is only read by the visitors", async () => {
    await render({ announcement: TEXT, announcementTime: dayjs().toDate() });
    expect(await screen.findByText(TEXT)).toBeTruthy();
    expect(screen.queryByText("Edit")).toBeNull();
  });

  it("disappears after the tourney", async () => {
    await render({
      announcement: TEXT,
      endTime: dayjs().subtract(1, "day").toDate(),
    });
    expect(screen.queryByText(TEXT)).toBeNull();
  });

  it("is sent after a confirmation", async () => {
    await render({}, true);
    fireEvent.click(await screen.findByText("Write an announcement"));
    fireEvent.change(
      await screen.findByLabelText("Text (200 characters maximum)"),
      { target: { value: ` ${TEXT} ` } },
    );
    fireEvent.click(screen.getByText("Submit"));
    await screen.findByText("Send this announcement?");
    expect(saveAnnouncement).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Yes"));
    await waitFor(() =>
      expect(saveAnnouncement).toHaveBeenCalledWith(UID, TEXT),
    );
  });
});
