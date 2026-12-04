// Whether an earlier session can be continued, tested on a made-up sessions API: no agent and no network.

import assert from "node:assert/strict";
import { test } from "node:test";
import { sessionState, type SessionReader } from "../lib/session-state";

const fail = (status: number) => Object.assign(new Error(`HTTP ${status}`), { status });

const fake = (state: { status?: string; lastStop?: string; messages?: number; error?: number }): SessionReader => ({
  status: async () => {
    if (state.error) throw fail(state.error);
    return state.status ?? "idle";
  },
  lastStop: async () => state.lastStop,
  userMessages: async (_id, cap) => Math.min(state.messages ?? 1, cap),
});

const stateOf = (state: Parameters<typeof fake>[0]) => sessionState(fake(state), "s", 40);

test("an idle session that ended its turn can go on", async () => {
  assert.equal(await stateOf({ lastStop: "end_turn" }), "open");
  assert.equal(await stateOf({}), "open");
});

test("a running session can go on: the next message waits its turn", async () => {
  assert.equal(await stateOf({ status: "running", lastStop: "requires_action" }), "open");
});

test("a spent budget, a cut off turn, the message limit and a terminated session close it", async () => {
  assert.equal(await stateOf({ lastStop: "budget_reached" }), "finished");
  assert.equal(await stateOf({ lastStop: "requires_action" }), "finished");
  assert.equal(await stateOf({ lastStop: "end_turn", messages: 40 }), "finished");
  assert.equal(await stateOf({ status: "terminated" }), "finished");
});

test("a session deleted at Anthropic is gone", async () => {
  assert.equal(await stateOf({ error: 404 }), "gone");
});

test("any other failure is not mistaken for an answer", async () => {
  await assert.rejects(stateOf({ error: 500 }));
});
