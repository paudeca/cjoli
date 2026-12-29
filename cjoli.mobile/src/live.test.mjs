import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { listenRanking } from "./live.ts";

let sockets;
let updates;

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
  receive(type) {
    this.onmessage({ data: JSON.stringify({ type }) });
  }
}

beforeEach(() => {
  sockets = [];
  updates = 0;
  globalThis.WebSocket = FakeSocket;
});

const listen = () =>
  listenRanking("https://server", "cholet2027", () => updates++);

test("updates when a score changes, not for the other messages", () => {
  const stop = listen();
  sockets[0].onopen();
  assert.equal(sockets[0].url, "wss://server/server/ws");
  assert.deepEqual(sockets[0].sent, [
    { type: "selectTourney", uid: "cholet2027" },
  ]);
  sockets[0].receive("users");
  assert.equal(updates, 0);
  sockets[0].receive("updateRanking");
  assert.equal(updates, 1);
  stop();
});

test("comes back after a cut, later and later, and catches up", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const stop = listen();
  sockets[0].onopen();
  sockets[0].close();
  t.mock.timers.tick(1000);
  assert.equal(sockets.length, 2);
  sockets[1].close();
  t.mock.timers.tick(1000);
  assert.equal(sockets.length, 2);
  t.mock.timers.tick(1000);
  assert.equal(sockets.length, 3);
  sockets[2].onopen();
  assert.equal(updates, 1);
  stop();
});

test("does not come back once stopped", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  listen()();
  t.mock.timers.tick(100000);
  assert.equal(sockets.length, 1);
});
