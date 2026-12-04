// The card of the day: dealt in cycles, stable, and changing at midnight Polish time.

import assert from "node:assert/strict";
import { test } from "node:test";
import { cardIdForDate, cycleOrder, FIRST_DAY, warsawDate } from "../lib/daily";

const ids = Array.from({ length: 52 }, (_, i) => `card-${String(i).padStart(2, "0")}`);
const seed = "test-seed";
const day = (n: number) => new Date(Date.parse(`${FIRST_DAY}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

test("every card comes exactly once in each cycle", () => {
  for (let cycle = 0; cycle < 5; cycle++) {
    const dealt = Array.from({ length: ids.length }, (_, i) => cardIdForDate(seed, ids, day(cycle * ids.length + i)));
    assert.deepEqual([...dealt].sort(), ids);
  }
});

test("a cycle never begins with the card that ended the one before", () => {
  for (let cycle = 1; cycle < 200; cycle++) {
    assert.notEqual(cycleOrder(seed, cycle, ids)[0], cycleOrder(seed, cycle - 1, ids).at(-1));
  }
});

test("the same seed always gives the same day, another seed another order", () => {
  assert.equal(cardIdForDate(seed, ids, day(10)), cardIdForDate(seed, [...ids].reverse(), day(10)));
  const order = (s: string) => cycleOrder(s, 0, ids).join();
  assert.equal(order(seed), order(seed));
  assert.notEqual(order(seed), order("another-seed"));
});

test("no card before the first day or for a malformed date", () => {
  assert.equal(cardIdForDate(seed, ids, "2026-11-30"), undefined);
  assert.equal(cardIdForDate(seed, ids, "not-a-date"), undefined);
  assert.ok(cardIdForDate(seed, ids, FIRST_DAY));
});

test("the day changes at midnight in Poland, not in UTC", () => {
  assert.equal(warsawDate(new Date("2026-12-04T22:59:00Z")), "2026-12-04");
  assert.equal(warsawDate(new Date("2026-12-04T23:00:00Z")), "2026-12-05");
  assert.equal(warsawDate(new Date("2027-07-01T21:59:00Z")), "2027-07-01");
  assert.equal(warsawDate(new Date("2027-07-01T22:00:00Z")), "2027-07-02");
});
