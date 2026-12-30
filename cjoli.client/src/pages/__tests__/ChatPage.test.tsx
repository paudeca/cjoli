import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRanking,
  createTeam,
  createTourney,
  createUser,
  initPage,
  mockGet,
  renderPageWithRoute,
  reset,
  setDesktop,
} from "../../__tests__/testUtils";
import ChatPage from "../ChatPage";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import WS from "jest-websocket-mock";
import { useEffect } from "react";
import { useUser } from "../../hooks/useUser";

let server: WS;

const url = import.meta.env.VITE_API_WS;

const reply = (message?: string, suggestions: string[] = []) =>
  act(async () => server.send({ message, suggestions }));

const InitChat = initPage(ChatPage, () => {
  const { loadUser } = useUser();
  useEffect(() => {
    loadUser({
      ...createUser({}),
      configs: [
        {
          tourneyId: 1,
          favoriteTeamId: 1,
          filteredTeamId: 0,
          useCustomEstimate: false,
          isAdmin: false,
        },
      ],
    });
  }, [loadUser]);
});

const renderChatPage = async ({
  uid,
  welcome,
}: {
  uid: string;
  welcome?: string;
}) => {
  mockGet(
    `${uid}/ranking`,
    createRanking({
      tourney: createTourney({ id: 1, teams: [createTeam({ id: 1 })] }),
    }),
    "ranking",
  );
  server = new WS(`${url}/chat/${uid}/ws`, { jsonProtocol: true });

  const { container } = await renderPageWithRoute(uid, <InitChat />);
  await server.connected;

  screen.getByText("Assistant");
  // the page asks for the welcome
  await expect(server).toReceiveMessage({ message: "" });
  screen.getByText("The assistant is writing…");
  await reply(welcome, welcome ? ["Who are the Lions?"] : []);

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
    await renderChatPage({ uid, welcome: "Welcome to the rink" });
    screen.getByText("Welcome to the rink");
    screen.getByText("Who are the Lions?");
    expect(screen.queryByText(/^Hello!/)).toBeNull();
  });

  it("has its own welcome when there is no answer", async () => {
    await renderChatPage({ uid: "123" });
    screen.getByText(/^Hello!/);
    screen.getByText("Who is first?");
  });

  it("shows the messages as text", async () => {
    const { container } = await renderChatPage({ uid: "123" });
    await reply("<img src=x>\nline");
    screen.getByText(/<img src=x>/);
    expect(container.querySelector("img")).toBeNull();
  });

  it("asks a suggested question, then waits for the answer", async () => {
    await renderChatPage({ uid: "123" });
    fireEvent.click(screen.getByText("Who is first?"));
    await expect(server).toReceiveMessage({
      message: "Who is first?",
      history: [],
    });
    screen.getByText("The assistant is writing…");
    expect(screen.queryByText("What is the next match?")).toBeNull();
    await reply("Caen", ["When does Caen play?"]);
    screen.getByText("Caen");
    expect(screen.queryByText("The assistant is writing…")).toBeNull();

    // the next questions follow the discussion
    expect(screen.queryByText("What is the next match?")).toBeNull();
    fireEvent.click(screen.getByText("When does Caen play?"));
    await expect(server).toReceiveMessage({
      message: "When does Caen play?",
      history: [
        { type: "user", message: "Who is first?" },
        { type: "assistant", message: "Caen" },
      ],
    });
  });

  it("asks the same question again when there is no answer", async () => {
    await renderChatPage({ uid: "123" });
    fireEvent.click(screen.getByText("Who is first?"));
    await expect(server).toReceiveMessage({
      message: "Who is first?",
      history: [],
    });
    await reply();
    screen.getByText("The assistant did not answer: try again");
    fireEvent.click(screen.getByRole("button", { name: "Who is first?" }));
    await expect(server).toReceiveMessage({
      message: "Who is first?",
      history: [],
    });
    expect(screen.getAllByText("Who is first?")).toHaveLength(1);
    expect(
      screen.queryByText("The assistant did not answer: try again"),
    ).toBeNull();
  });

  it("stops waiting and connects again when the connection is cut", async () => {
    await renderChatPage({ uid: "123" });
    fireEvent.click(screen.getByText("Who is first?"));
    await expect(server).toReceiveMessage({
      message: "Who is first?",
      history: [],
    });
    await act(async () => server.close());
    screen.getByText("The assistant did not answer: try again");
    screen.getByText("Connecting…");
    server = new WS(`${url}/chat/123/ws`, { jsonProtocol: true });
    await waitFor(() => screen.getByRole("button", { name: "Who is first?" }), {
      timeout: 4000,
    });
  });

  it("suggests a question about the favorite team", async () => {
    await renderChatPage({ uid: "123" });
    await screen.findByText(/^When does team1 play\?$/);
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
