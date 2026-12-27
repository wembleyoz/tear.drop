import assert from "node:assert/strict";
import { test } from "node:test";
import { capsReached, forEarlyStart, tallySessions } from "../lib/session-caps";

const NOW = Date.parse("2026-12-27T12:00:00Z");
const HOUR_AGO = new Date(NOW - 3600_000);
const CAPS = { hour: 3, day: 5 };

/** A list of sessions begun so many minutes ago, and how far it was read. */
function begun(...minutes: number[]) {
  const list = { read: 0, sessions: sessions() };
  async function* sessions() {
    for (const m of minutes) {
      list.read++;
      yield { created_at: new Date(NOW - m * 60_000).toISOString() };
    }
  }
  return list;
}

test("one list gives both counts, and exactly an hour ago still belongs to the hour", async () => {
  assert.deepEqual(await tallySessions(begun(1, 60, 61, 700).sessions, HOUR_AGO, CAPS), { hour: 2, day: 4 });
  assert.deepEqual(await tallySessions(begun().sessions, HOUR_AGO, CAPS), { hour: 0, day: 0 });
});

test("the list is not read past either cap", async () => {
  const hour = begun(1, 2, 3, 4, 5);
  await tallySessions(hour.sessions, HOUR_AGO, CAPS);
  assert.equal(hour.read, 3);
  const day = begun(100, 200, 300, 400, 500, 600, 700);
  await tallySessions(day.sessions, HOUR_AGO, CAPS);
  assert.equal(day.read, 5);
});

test("either cap closes the way, with the deleted ones counted in", () => {
  const none = { hour: 0, day: 0 };
  assert.equal(capsReached({ hour: 2, day: 4 }, none, CAPS), false);
  assert.equal(capsReached({ hour: 3, day: 3 }, none, CAPS), true);
  assert.equal(capsReached({ hour: 0, day: 5 }, none, CAPS), true);
  assert.equal(capsReached({ hour: 2, day: 2 }, { hour: 1, day: 1 }, CAPS), true);
  assert.equal(capsReached({ hour: 0, day: 3 }, { hour: 0, day: 2 }, CAPS), true);
});

test("conversations opened ahead may take only half of a cap", () => {
  assert.deepEqual(forEarlyStart({ hour: 5, day: 12 }), { hour: 2, day: 6 });
});
