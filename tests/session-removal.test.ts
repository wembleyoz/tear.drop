// Deleting an agent session, tested on a made-up sessions API: no agent and no network.

import assert from "node:assert/strict";
import { test } from "node:test";
import { removeSession, type SessionsApi } from "../lib/session-removal";

const fail = (status: number) => Object.assign(new Error(`HTTP ${status}`), { status });

/** A session in the given state. Removing it fails while it is running. */
function fake(state: { status: string; gone?: boolean; broken?: boolean; stops?: boolean }) {
  const calls: string[] = [];
  const api: SessionsApi = {
    remove: async () => {
      calls.push("remove");
      if (state.broken) throw fail(500);
      if (state.gone) throw fail(404);
      if (state.status === "running") throw fail(400);
      state.gone = true;
    },
    status: async () => {
      calls.push("status");
      if (state.gone) throw fail(404);
      return state.status;
    },
    interrupt: async () => {
      calls.push("interrupt");
      if (state.stops !== false) state.status = "idle";
    },
  };
  return { api, calls, state };
}

const quick = { pauseMs: 1, tries: 3 };

test("an idle session is simply deleted", async () => {
  const { api, calls, state } = fake({ status: "idle" });
  await removeSession(api, "s", quick);
  assert.equal(state.gone, true);
  assert.deepEqual(calls, ["remove"]);
});

test("a session already gone counts as deleted", async () => {
  const { api, calls } = fake({ status: "idle", gone: true });
  await removeSession(api, "s", quick);
  assert.deepEqual(calls, ["remove"]);
});

test("a running session is interrupted first", async () => {
  const { api, calls, state } = fake({ status: "running" });
  await removeSession(api, "s", quick);
  assert.equal(state.gone, true);
  assert.deepEqual(calls, ["remove", "status", "interrupt", "status", "remove"]);
});

test("a session that will not stop stays, and the failure is passed on", async () => {
  const { api, state } = fake({ status: "running", stops: false });
  await assert.rejects(removeSession(api, "s", quick), /HTTP 400/);
  assert.equal(state.gone, undefined);
});

test("another failure is passed on without interrupting", async () => {
  const { api, calls } = fake({ status: "idle", broken: true });
  await assert.rejects(removeSession(api, "s", quick), /HTTP 500/);
  assert.deepEqual(calls, ["remove", "status"]);
});
