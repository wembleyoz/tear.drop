// Grouping the history by day, as the side menu shows it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { groupByDay } from "../app/dates";

test("today, yesterday and then months, in the order given", () => {
  const now = new Date(2026, 11, 4, 12);
  const at = (month: number, day: number, hour = 10) => ({ at: new Date(2026, month, day, hour).toISOString() });
  const groups = groupByDay([at(11, 4, 11), at(11, 4, 9), at(11, 3, 23), at(11, 1), at(10, 30), at(10, 2)], now);
  assert.deepEqual(
    groups.map((g) => [g.label, g.entries.map((e) => e.when)]),
    [
      ["Dzisiaj", ["11:00", "09:00"]],
      ["Wczoraj", ["23:00"]],
      ["grudzień 2026", ["1 grudnia"]],
      ["listopad 2026", ["30 listopada", "2 listopada"]],
    ],
  );
});
