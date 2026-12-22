import { test } from "node:test";
import assert from "node:assert/strict";
import { idleEvent } from "../lib/witness";

test("a finished turn is done", () => {
  assert.deepEqual(idleEvent("end_turn"), { type: "done" });
  assert.deepEqual(idleEvent(undefined), { type: "done" });
});

test("a spent budget ends the conversation", () => {
  const ev = idleEvent("budget_reached");
  assert.equal(ev.type, "error");
  assert.equal(ev.type === "error" && ev.ended, true);
});

test("a session that gave up trying says so, and the conversation stays open", () => {
  const ev = idleEvent("retries_exhausted");
  assert.ok(ev.type === "error" && !ev.ended && ev.message.includes("Coś przerwało rozmowę"));
});

test("a refused reply shows a line instead of nothing and keeps the conversation open", () => {
  const ev = idleEvent("refusal");
  assert.equal(ev.type, "error");
  assert.ok(ev.type === "error" && !ev.ended && ev.message.includes("Świadek nie może teraz odpowiedzieć"));
});
