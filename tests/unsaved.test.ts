// Finding old unsaved conversations, tested on a made-up list of sessions: no agent, no database.

import assert from "node:assert/strict";
import { test } from "node:test";
import { sweepUnsaved, type OldSession, type SweepDeps } from "../lib/unsaved";

const now = new Date("2026-12-20T12:00:00Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 3600_000);

function fake(sessions: OldSession[], saved: string[]) {
  const queued: string[] = [];
  let asked: Date | null = null;
  const deps: SweepDeps = {
    async *listCreatedBefore(before) {
      asked = before;
      yield* sessions;
    },
    savedAmong: async (ids) => new Set(ids.filter((id) => saved.includes(id))),
    queue: async (list) => {
      queued.push(...list.map((s) => s.id));
    },
  };
  return { deps, queued, asked: () => asked };
}

test("queues sessions older than a week that no account holds, and keeps the saved ones", async () => {
  const store = fake(
    [
      { id: "old-unsaved", createdAt: daysAgo(10) },
      { id: "old-saved", createdAt: daysAgo(9) },
      { id: "week-unsaved", createdAt: daysAgo(7.5) },
    ],
    ["old-saved"],
  );
  assert.equal(await sweepUnsaved(store.deps, now), 2);
  assert.deepEqual(store.queued, ["old-unsaved", "week-unsaved"]);
  assert.deepEqual(store.asked(), daysAgo(7));
});

test("never queues a session younger than a week, even if the list returns one", async () => {
  const store = fake([{ id: "fresh", createdAt: daysAgo(2) }], []);
  assert.equal(await sweepUnsaved(store.deps, now), 0);
  assert.deepEqual(store.queued, []);
});

test("works in batches and stops at the cap", async () => {
  const sessions = Array.from({ length: 25 }, (_, i) => ({ id: `s${i}`, createdAt: daysAgo(30) }));
  const store = fake(sessions, ["s3"]);
  assert.equal(await sweepUnsaved(store.deps, now, { cap: 20, batch: 7 }), 19);
  assert.equal(store.queued.length, 19);
  assert.ok(!store.queued.includes("s3"));
  assert.ok(!store.queued.includes("s20"));
});
