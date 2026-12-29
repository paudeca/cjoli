import { act, fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createUser,
  initPage,
  renderPage,
  reset,
} from "../../__tests__/testUtils";
import { useModal } from "../../hooks/useModal";
import * as cjoliService from "../../services/cjoliService";
import LoginModal from "../LoginModal";

const Page = initPage(LoginModal, () => {
  const { show, setShow } = useModal("login");
  if (show === undefined) setTimeout(() => setShow(true));
});

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label, { selector: "input" }), {
    target: { value },
  });

const submit = () =>
  act(async () => {
    fireEvent.click(screen.getByText("Submit"));
  });

describe("LoginModal", () => {
  beforeEach(() => {
    reset();
    vi.restoreAllMocks();
    vi.spyOn(cjoliService, "getUser").mockResolvedValue(createUser({}));
  });

  it("logs in", async () => {
    const login = vi.spyOn(cjoliService, "login").mockResolvedValue(true);
    await renderPage(<Page />);
    await screen.findByLabelText("Login", { selector: "input" });
    type("Login", "marie");
    type("Password", "secret");
    await submit();
    expect(login).toHaveBeenCalledTimes(1);
  });

  it("creates an account in the same window", async () => {
    const register = vi.spyOn(cjoliService, "register").mockResolvedValue(true);
    const login = vi.spyOn(cjoliService, "login").mockResolvedValue(true);
    await renderPage(<Page />);
    await screen.findByLabelText("Login", { selector: "input" });
    type("Login", "marie");
    fireEvent.click(screen.getByText("Create an account"));
    type("Password", "secret");
    type("Confirm Password", "other");
    await submit();
    expect(register).not.toHaveBeenCalled();

    type("Confirm Password", "secret");
    await submit();
    // the name typed before is kept
    expect(register.mock.calls[0][0]).toMatchObject({ login: "marie" });
    expect(login).not.toHaveBeenCalled();
  });

  it("goes back to the login without the confirmation", async () => {
    const login = vi.spyOn(cjoliService, "login").mockResolvedValue(true);
    await renderPage(<Page />);
    fireEvent.click(await screen.findByText("Create an account"));
    fireEvent.click(screen.getByText("I already have an account"));
    type("Login", "marie");
    type("Password", "secret");
    await submit();
    expect(login).toHaveBeenCalledTimes(1);
  });
});
