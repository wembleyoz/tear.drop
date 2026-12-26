// The exercises: the light of the panes, the next step, the session and what is read back.

import assert from "node:assert/strict";
import { test } from "node:test";
import * as engine from "../lib/exercises/engine";
import type { Entry, Feel, LevelId, Session } from "../lib/exercises/engine";
import { rosette as path } from "../lib/exercises/rosette";

const [first, second, third] = path.exercises.map((e) => e.id);
let made = 0;
const entry = (exercise: string, feel: Feel, level: LevelId = "krotki", endedAt = ++made): Entry => ({
  id: `e${++made}`, path: path.id, exercise, level, feel, seconds: 180, note: "", endedAt,
});
const all = (...levels: LevelId[]) => levels.flatMap((level) => path.exercises.map((e) => entry(e.id, "wracala", level)));

test("the rosette is whole: 4 stages, 12 exercises, 3 lengths", () => {
  engine.checkPath(path);
  assert.deepEqual([path.stages.length, path.exercises.length, path.levels.map((l) => l.minutes)], [4, 12, [3, 7, 12]]);
});

test("a path that contradicts itself is refused", () => {
  const [one, two] = path.exercises;
  assert.throws(() => engine.checkPath({ ...path, exercises: [one, one] }), /repeated exercise/);
  assert.throws(() => engine.checkPath({ ...path, exercises: [{ ...two, stage: "x" }] }), /unknown stage/);
  assert.throws(() => engine.checkPath({ ...path, exercises: [{ ...two, steps: two.steps.slice(1) }] }), /add up/);
});

test("a pane is dim after one hard session and lit after two, or after one other", () => {
  const pane = { exercise: first, level: "krotki" as const };
  const hard = entry(first, "trudno");
  assert.equal(engine.lightOf(path, [], pane), "dark");
  assert.equal(engine.lightOf(path, [hard], pane), "dim");
  assert.equal(engine.lightOf(path, [hard, entry(first, "trudno")], pane), "lit");
  assert.equal(engine.lightOf(path, [entry(first, "wracala")], pane), "lit");
  assert.equal(engine.lightOf(path, [entry(first, "wracala", "sredni")], pane), "dark");
});

test("next: the beginning, then a repeat until the pane is lit", () => {
  assert.deepEqual(engine.nextChoice(path, []), { exercise: first, level: "krotki" });
  const hard = [entry(second, "trudno")];
  assert.deepEqual(engine.nextChoice(path, hard), { exercise: second, level: "krotki" });
  assert.deepEqual(engine.nextChoice(path, [...hard, entry(second, "trudno")]), { exercise: first, level: "krotki" });
});

test("next: a calm session goes deeper, but not twice in a row and not from the first entry", () => {
  const calm = [entry(first, "wracala"), entry(second, "spokojna")];
  assert.deepEqual(engine.nextChoice(path, calm), { exercise: second, level: "sredni" });
  const again = [...calm, entry(second, "spokojna", "sredni")];
  assert.deepEqual(engine.nextChoice(path, again), { exercise: third, level: "krotki" });
  assert.deepEqual(engine.nextChoice(path, [entry(first, "spokojna")]), { exercise: second, level: "krotki" });
});

test("next: going deeper never means the shortest length", () => {
  const list = [entry(first, "wracala"), entry(third, "spokojna", "sredni")];
  assert.deepEqual(engine.nextChoice(path, list), { exercise: second, level: "krotki" });
});

test("next: all at 3 minutes, then 7, then 12, then what was done longest ago", () => {
  assert.deepEqual(engine.nextChoice(path, all("krotki")), { exercise: first, level: "sredni" });
  assert.deepEqual(engine.nextChoice(path, all("krotki", "sredni")), { exercise: first, level: "dlugi" });
  const full = [...all("krotki", "sredni", "dlugi"), entry(first, "wracala")];
  assert.deepEqual(engine.nextChoice(path, full), { exercise: second, level: "dlugi" });
});

test("the order of the list does not matter, and unknown entries are passed over", () => {
  const list = [entry(first, "wracala"), entry(second, "spokojna")];
  const strange = entry("dawne-cwiczenie", "trudno");
  assert.deepEqual(engine.nextChoice(path, [strange, ...list.toReversed()]), { exercise: second, level: "sredni" });
  assert.equal(engine.isEntry(strange), true);
});

test("an entry with the same id is added once", () => {
  const one = entry(first, "wracala");
  assert.equal(engine.withEntry([one], { ...one, note: "x" }).length, 1);
});

const start = () => engine.begin(path, { exercise: first, level: "krotki" }, "id", 1000);

test("a pause keeps the time that was left", () => {
  const paused = engine.pause(start(), 61_000);
  assert.equal(engine.remainingOf(paused, 999_999), 120_000);
  assert.equal(engine.pause(paused, 999_999), paused);
  const again = engine.resume(paused, 500_000);
  assert.equal(engine.remainingOf(again, 510_000), 110_000);
});

test("the end comes once, at the moment it was due", () => {
  assert.equal(engine.settle(start(), 180_999).state, "running");
  const ended = engine.settle(start(), 400_000);
  assert.deepEqual([ended.state, ended.state === "rating" && ended.endedAt], ["rating", 181_000]);
  const drafted = engine.withDraft(ended, " ślad ");
  assert.equal(engine.settle(drafted, 500_000), drafted);
  assert.equal(engine.pause(start(), 400_000).state, "rating");
  assert.deepEqual(engine.entryFrom(drafted, "wracala"), {
    id: "id", path: path.id, exercise: first, level: "krotki", seconds: 180, feel: "wracala", note: "ślad", endedAt: 181_000,
  });
  assert.equal(engine.entryFrom(start(), "wracala"), null);
});

test("what is read back waits in a pause, or for its rating", () => {
  const back = (s: unknown, now: number) => engine.restore(path, JSON.parse(JSON.stringify(s)), now);
  const paused = back(start(), 31_000) as Session;
  assert.equal(paused.state, "paused");
  assert.equal(engine.remainingOf(paused, 0), 150_000);
  assert.equal(back(start(), 999_999)?.state, "rating");
  const drafted = engine.withDraft(engine.settle(start(), 999_999), "szkic");
  assert.deepEqual(back(drafted, 9_999_999), drafted);
  for (const bad of [null, "x", [], {}, { ...start(), exercise: "x" }, { ...start(), endsAt: null }, { ...start(), seconds: 0 }]) {
    assert.equal(back(bad, 0), null);
  }
});

test("steps change at their shares of the time", () => {
  const exercise = path.exercises[0]; // 0.15, 0.40, 0.30, 0.15
  assert.deepEqual(engine.boundaries(exercise, 180), [0, 27_000, 99_000, 153_000, 180_000]);
  assert.deepEqual([180_000, 153_001, 153_000, 81_000, 1, 0].map((left) => engine.stepAt(exercise, 180, left)), [0, 0, 1, 2, 3, 3]);
  for (const e of path.exercises) for (const l of path.levels) {
    assert.equal(engine.boundaries(e, l.minutes * 60).at(-1), l.minutes * 60_000);
  }
});

test("the clock", () => {
  assert.deepEqual([180_000, 179_001, 61_000, 1, 0].map(engine.clock), ["3:00", "3:00", "1:01", "0:01", "0:00"]);
});
