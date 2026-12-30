import { act, fireEvent, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import {
  createUser,
  mockGet,
  mockPost,
  renderPage,
} from "../../__tests__/testUtils";
import AdminPage from "../AdminPage";

beforeEach(() => {
  vi.resetAllMocks();
});

it("gives a new code, only to a player", async () => {
  mockGet(
    "user/list",
    [
      createUser({ id: 1, login: "admin1" }),
      createUser({ id: 2, login: "marie", role: "PLAYER" }),
    ],
    "users",
  );
  const post = mockPost("users/2/code", () => "ABC234", "code");
  await renderPage(<AdminPage />);
  fireEvent.click(await screen.findByText("admin1"));
  expect(screen.queryByText("New code")).toBeNull();
  fireEvent.click(screen.getByText("marie"));
  await act(async () => {
    fireEvent.click(await screen.findByText("New code"));
  });
  await screen.findByText("ABC234");
  expect(post).toHaveBeenCalledTimes(1);
});
