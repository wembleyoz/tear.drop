// Saving a turn, tested on a made-up stream of events and a writer in memory: no agent, no database.

import assert from "node:assert/strict";
import { test } from "node:test";
import { logFailure } from "../lib/log";
import { recordTurn, type Entry, type TurnWriter } from "../lib/record";
import type { UiEvent } from "../lib/witness";

const PRIVATE = "Zdanie, które nie może trafić do logu.";

const card = {
  id: "roots-seed",
  title: "The Seed",
  group: "Roots",
  group_pl: "Korzenie",
  letter: "א",
  letter_name: "Alef",
  symbol: "x",
};

const turn: UiEvent[] = [
  { type: "delta", id: "m1", text: "Pocz" },
  { type: "message", id: "m1", text: "Początek." },
  { type: "card", card },
  { type: "pause" },
  { type: "message", id: "m2", text: "  " },
  { type: "tear", sentence: PRIVATE, card_id: "roots-seed", gospel_text: "z talii" },
  { type: "delta", id: "m3", text: "Kon" },
  { type: "message", id: "m3", text: "Koniec." },
  { type: "done" },
];

async function* streamOf(events: UiEvent[], failure?: Error): AsyncGenerator<UiEvent> {
  for (const event of events) yield event;
  if (failure) throw failure;
}

async function collect(events: AsyncIterable<UiEvent>): Promise<UiEvent[]> {
  const seen: UiEvent[] = [];
  for await (const event of events) seen.push(event);
  return seen;
}

function memory(options: { failAt?: number; refuse?: boolean; delay?: number } = {}) {
  const kept: Entry[] = [];
  let calls = 0;
  let ended = 0;
  const writer: TurnWriter = {
    async add(entry) {
      const call = calls++;
      // Later writes answer faster, so a missing queue would put them out of order.
      if (options.delay) await new Promise((done) => setTimeout(done, Math.max(1, options.delay! - call * 5)));
      if (call === options.failAt) throw Object.assign(new Error(`insert failed, params: ${PRIVATE}`), { code: "XX000" });
      if (options.refuse) return false;
      kept.push(entry);
      return true;
    },
    async end() {
      ended++;
      return true;
    },
  };
  return { writer, kept, calls: () => calls, ended: () => ended };
}

test("keeps the message first, then final messages, cards and tears, in order", async () => {
  const store = memory({ delay: 30 });
  await collect(recordTurn("Pytanie.", streamOf(turn), store.writer));
  assert.deepEqual(store.kept, [
    { kind: "person", text: "Pytanie." },
    { kind: "witness", text: "Początek." },
    { kind: "card", cardId: "roots-seed" },
    { kind: "tear", sentence: PRIVATE, cardId: "roots-seed" },
    { kind: "witness", text: "Koniec." },
  ]);
  assert.equal(store.ended(), 0);
});

test("passes every event on unchanged, and marks the tear as saved", async () => {
  const seen = await collect(recordTurn("Pytanie.", streamOf(turn), memory().writer));
  assert.deepEqual(
    seen,
    turn.map((event) => (event.type === "tear" ? { ...event, saved: true } : event)),
  );
});

test("marks the tear as not saved when consent no longer stands", async () => {
  const seen = await collect(recordTurn("Pytanie.", streamOf(turn), memory({ refuse: true }).writer));
  assert.equal(seen.find((event) => event.type === "tear")?.saved, false);
});

test("a failed write does not interrupt the conversation, and its log holds no content", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  const store = memory({ failAt: 1 });
  const seen = await collect(recordTurn(PRIVATE, streamOf(turn), store.writer, (error) => logFailure("saving a turn", error)));
  assert.equal(seen.length, turn.length);
  assert.equal(seen.find((event) => event.type === "tear")?.saved, false);
  assert.equal(store.calls(), 2, "after a failure the rest of the turn is left alone");
  assert.equal(log.mock.callCount(), 1);
  const written = log.mock.calls[0].arguments.join(" ");
  assert.equal(written, "saving a turn failed: Error (XX000)");
});

test("marks the conversation ended when the agent says so", async () => {
  const store = memory();
  await collect(recordTurn("x", streamOf([{ type: "error", ended: true, message: "Koniec." }]), store.writer));
  assert.equal(store.ended(), 1);
  const other = memory();
  await collect(recordTurn("x", streamOf([{ type: "error", message: "Chwilowy błąd." }]), other.writer));
  assert.equal(other.ended(), 0);
});

test("finishes its writes when the turn breaks off, and passes the failure on", async () => {
  const store = memory({ delay: 20 });
  const broken = streamOf(turn.slice(0, 3), new Error("stream broke"));
  await assert.rejects(collect(recordTurn("Pytanie.", broken, store.writer)), /stream broke/);
  assert.deepEqual(store.kept.map((entry) => entry.kind), ["person", "witness", "card"]);
});

test("a tear kept with the button saves no message from the person", async () => {
  const store = memory();
  const kept: UiEvent[] = [
    { type: "tear", sentence: PRIVATE },
    { type: "message", id: "m1", text: "Twoje zdanie." },
    { type: "done" },
  ];
  const seen = await collect(recordTurn(null, streamOf(kept), store.writer));
  assert.deepEqual(store.kept, [
    { kind: "tear", sentence: PRIVATE, cardId: null },
    { kind: "witness", text: "Twoje zdanie." },
  ]);
  assert.deepEqual(seen[0], { type: "tear", sentence: PRIVATE, saved: true });
});
