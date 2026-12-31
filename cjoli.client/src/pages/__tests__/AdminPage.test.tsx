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

it("gives a new code to a player, a temporary password to an account", async () => {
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
  await screen.findByText("Temporary password");
  fireEvent.click(screen.getByText("marie"));
  await act(async () => {
    fireEvent.click(await screen.findByText("New code"));
  });
  expect(post).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.click(await screen.findByText("Yes"));
  });
  await screen.findByText("ABC234");
  expect(post).toHaveBeenCalledTimes(1);
});
