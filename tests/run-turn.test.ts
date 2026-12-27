// One turn on the server, against an invented agent API: nothing reaches the real one.

import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { runTurn, type UiEvent } from "../lib/witness";

process.env.ANTHROPIC_API_KEY = "test";
const MAX = 40;
process.env.TEARDROP_MAX_TURNS = String(MAX);

const realFetch = globalThis.fetch;
after(() => void (globalThis.fetch = realFetch));

let calls: string[];
let streamClosed: boolean;
let sendFails: boolean;

const EVENTS = [
  { type: "agent.message", id: "a", content: [{ type: "text", text: "Jestem." }] },
  { type: "session.status_idle", id: "b", stop_reason: { type: "end_turn" } },
];

beforeEach(() => {
  calls = [];
  streamClosed = false;
  sendFails = false;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const { pathname } = new URL(String(input instanceof Request ? input.url : input));
    if (pathname.endsWith("/stream")) {
      calls.push("stream");
      init?.signal?.addEventListener("abort", () => (streamClosed = true));
      const body = EVENTS.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join("");
      return new Response(body, { headers: { "Content-Type": "text/event-stream" } });
    }
    calls.push("send");
    if (sendFails) return Response.json({ error: { message: "no" } }, { status: 400 });
    return Response.json({ data: [] });
  }) as typeof fetch;
});

async function all(turn: AsyncIterable<UiEvent>) {
  const events: UiEvent[] = [];
  for await (const event of turn) events.push(event);
  return events;
}

test("the stream opens while the messages are counted, and the message goes only after both", async () => {
  let count!: (n: number) => void;
  const sent: number[] = [];
  const turn = all(runTurn("s", "Dzień dobry", new Promise((resolve) => (count = resolve)), (n) => void sent.push(n)));
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.deepEqual(calls, ["stream"]);
  assert.deepEqual(sent, []);
  count(0);
  assert.deepEqual(await turn, [{ type: "message", id: "a", text: "Jestem." }, { type: "done" }]);
  assert.deepEqual(calls, ["stream", "send"]);
  assert.deepEqual(sent, [0]);
});

test("a conversation at its limit takes no message, and its stream is closed", async () => {
  const [event, ...rest] = await all(runTurn("s", "x", Promise.resolve(MAX)));
  assert.equal(event.type === "error" && event.ended, true);
  assert.deepEqual(rest, []);
  assert.equal(calls.includes("send"), false);
  assert.equal(streamClosed || !calls.includes("stream"), true);
});

test("when the messages cannot be counted nothing is sent, and the failure is the count's own", async () => {
  await assert.rejects(all(runTurn("s", "x", Promise.reject(new Error("gone")))), /gone/);
  assert.equal(calls.includes("send"), false);
});

test("a message the agent did not take is not told of as sent", async () => {
  sendFails = true;
  const sent: number[] = [];
  await assert.rejects(all(runTurn("s", "x", Promise.resolve(0), (n) => void sent.push(n))));
  assert.deepEqual(sent, []);
});
