import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { createChat, EMPTY_CHAT, getFailedMessage } from "./chat.ts";

let sockets;
let state;

class FakeSocket {
  sent = [];
  constructor(url) {
    this.url = url;
    sockets.push(this);
  }
  send(text) {
    this.sent.push(JSON.parse(text));
  }
  close() {
    this.onclose();
  }
  reply(message, suggestions = []) {
    this.onmessage({ data: JSON.stringify({ message, suggestions }) });
  }
}

beforeEach(() => {
  sockets = [];
  state = EMPTY_CHAT;
  globalThis.WebSocket = FakeSocket;
});

const open = () => {
  const chat = createChat((s) => (state = s));
  const stop = chat.connect("https://server", "cholet2027", 6);
  sockets[0].onopen();
  return { ...chat, stop };
};

test("asks for the welcome, then a question with the discussion", () => {
  const { ask } = open();
  assert.equal(
    sockets[0].url,
    "wss://server/chat/cholet2027/ws?lang=fr&favoriteTeamId=6",
  );
  assert.deepEqual(sockets[0].sent, [{ message: "" }]);
  assert.equal(state.isWaiting, true);
  // one question at a time
  ask("Trop tôt");
  sockets[0].reply("Bienvenue", ["Qui est premier ?"]);
  assert.equal(state.isWaiting, false);
  assert.deepEqual(state.suggestions, ["Qui est premier ?"]);

  ask("Qui est premier ?");
  assert.deepEqual(sockets[0].sent.slice(1), [
    {
      message: "Qui est premier ?",
      history: [{ type: "assistant", message: "Bienvenue" }],
    },
  ]);
});

test("asks the same question again without answer", () => {
  const { ask } = open();
  sockets[0].reply("Bienvenue");
  ask("Qui est premier ?");
  assert.equal(getFailedMessage(state), undefined);
  sockets[0].reply(null);
  assert.equal(getFailedMessage(state), "Qui est premier ?");
  ask("Qui est premier ?");
  assert.equal(state.messages.length, 2);
  assert.equal(sockets[0].sent.at(-1).history.length, 1);
});

test("keeps the discussion when the app comes back", () => {
  const { ask, stop, connect } = open();
  sockets[0].reply("Bienvenue");
  ask("Qui est premier ?");
  stop();
  assert.equal(state.isOpen, false);
  assert.equal(getFailedMessage(state), "Qui est premier ?");
  connect("https://server", "cholet2027", 6);
  sockets[1].onopen();
  // no second welcome
  assert.deepEqual(sockets[1].sent, []);
  ask("Qui est premier ?");
  assert.equal(sockets[1].sent[0].history[0].message, "Bienvenue");
});

test("connects again after a cut", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  open();
  sockets[0].reply("Bienvenue");
  sockets[0].close();
  assert.equal(state.isOpen, false);
  t.mock.timers.tick(1000);
  sockets[1].onopen();
  assert.equal(state.isOpen, true);
  assert.equal(state.messages.length, 1);
});
