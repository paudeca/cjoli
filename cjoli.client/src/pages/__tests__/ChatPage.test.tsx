import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createUser,
  initPage,
  renderPageWithRoute,
  reset,
  setDesktop,
} from "../../__tests__/testUtils";
import ChatPage from "../ChatPage";
import { act, fireEvent, screen } from "@testing-library/react";
import WS from "jest-websocket-mock";
import { useEffect } from "react";
import { useUser } from "../../hooks/useUser";

let server: WS;

const url = import.meta.env.VITE_API_WS;

const InitChat = initPage(ChatPage, () => {
  const { loadUser } = useUser();
  useEffect(() => {
    loadUser(createUser({}));
  }, [loadUser]);
});

const renderChatPage = async ({ uid }: { uid: string }) => {
  const welcome = "welcome";
  server = new WS(`${url}/chat/${uid}/ws`);
  server.on("connection", () => {
    server.send(welcome);
  });

  const { container } = await renderPageWithRoute(uid, <InitChat />);
  await server.connected;

  screen.getByText("Assistant");
  screen.getByText(welcome);

  return { container };
};

describe("ChatPage", () => {
  beforeEach(async () => {
    reset();
    vi.resetAllMocks();
  });
  afterEach(() => {
    server.close();
    WS.clean();
  });
  it("render", async () => {
    const uid = "123";
    await renderChatPage({ uid });
  });

  it("shows the messages as text", async () => {
    const { container } = await renderChatPage({ uid: "123" });
    await act(async () => server.send("<img src=x>\nline"));
    screen.getByText(/<img src=x>/);
    expect(container.querySelector("img")).toBeNull();
  });

  it("asks a suggested question, then waits for the answer", async () => {
    await renderChatPage({ uid: "123" });
    fireEvent.click(screen.getByText("Who is first?"));
    await expect(server).toReceiveMessage("Who is first?");
    screen.getByText("The assistant is writing…");
    expect(screen.queryByText("What is the next match?")).toBeNull();
    await act(async () => server.send("Caen"));
    screen.getByText("Caen");
    expect(screen.queryByText("The assistant is writing…")).toBeNull();
  });

  it("desktop", async () => {
    setDesktop();

    const uid = "123";
    await renderChatPage({ uid });
  });

  /*it("sendMessage", async () => {
    const uid = "123";
    const { container } = await renderChatPage({ uid });

    const message = "message";
    const input = container.querySelector("input[name='message']");
    fireEvent.change(input, { target: { value: message } });

    const send = screen.getByText("Send");
    await act(() => {
      fireEvent.submit(send);
    });
    await server.nextMessage;
    screen.getByText(message);
  });*/
});
