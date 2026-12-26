import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { PRACTICE_CONSENT_VERSION } from "../lib/consent";
import { NOTE_LIMIT, type Entry } from "../lib/exercises/engine";
import { appRouter, createCaller, type Context } from "../lib/trpc/router";

const ID = "3f0b1c52-6c1f-4c0e-9a55-0d8f1f2a7b10";
const entry: Entry = {
  id: ID, path: "rozeta", exercise: "jeden-oddech", level: "krotki", feel: "wracala", seconds: 180, note: "", endedAt: 1_798_000_000_000,
};

/** A database of one map per person. */
function records(consented = true) {
  const kept = new Map<string, Entry[]>();
  const of = (user: string) => kept.get(user) ?? [];
  const calls: string[] = [];
  const made = {
    practiceConsent: async () => ({ given: consented, givenAt: null }),
    givePracticeConsent: async () => (consented = true),
    withdrawPracticeConsent: async (user: string) => void (kept.delete(user), (consented = false)),
    listEntries: async (user: string) => (calls.push("list"), of(user)),
    putEntry: async (user: string, e: Entry) => consented && Boolean(kept.set(user, [...of(user).filter((x) => x.id !== e.id), e])),
    importEntries: async (user: string, list: Entry[]) => consented && Boolean(kept.set(user, [...of(user), ...list])),
    changeEntryNote: async (user: string, id: string) => (!consented ? "no-consent" : of(user).some((x) => x.id === id) ? "done" : "missing"),
    deleteEntry: async (user: string, id: string) => void kept.set(user, of(user).filter((x) => x.id !== id)),
  } as Context["records"];
  return { made, calls };
}

const caller = (userId: string | null, consented = true) => createCaller({ userId, records: records(consented).made }).practice;
const code = (expected: string) => (error: unknown) => (error as { code?: string }).code === expected;

test("nothing answers without signing in", async () => {
  const guest = caller(null);
  for (const call of [
    () => guest.list(), () => guest.put(entry), () => guest.importMany([entry]), () => guest.setNote({ id: ID, note: "" }),
    () => guest.remove({ id: ID }), () => guest.consent(), () => guest.withdrawConsent(),
    () => guest.giveConsent({ accepted: true, version: PRACTICE_CONSENT_VERSION }),
  ]) await assert.rejects(call, code("UNAUTHORIZED"));
});

test("without consent nothing is written, and nothing is read", async () => {
  const { made, calls } = records(false);
  const { practice } = createCaller({ userId: "a", records: made });
  assert.deepEqual((await practice.list()).entries, []);
  assert.deepEqual(calls, []);
  await assert.rejects(() => practice.put(entry), code("FORBIDDEN"));
  await assert.rejects(() => practice.importMany([entry]), code("FORBIDDEN"));
  await assert.rejects(() => practice.setNote({ id: ID, note: "" }), code("FORBIDDEN"));
});

test("consent counts only when given to the current wording", async () => {
  const mine = caller("a", false);
  await assert.rejects(() => mine.giveConsent({ accepted: true, version: "2026-12-04" }), code("BAD_REQUEST"));
  await assert.rejects(() => mine.giveConsent({ accepted: false, version: PRACTICE_CONSENT_VERSION }), code("BAD_REQUEST"));
  await mine.giveConsent({ accepted: true, version: PRACTICE_CONSENT_VERSION });
  await mine.put(entry);
  assert.deepEqual((await mine.list()).entries, [entry]);
});

test("keeps only an entry's own fields, and refuses what is not one", async () => {
  const mine = caller("a");
  await mine.put({ ...entry, userId: "b", more: "x" } as Entry);
  assert.deepEqual((await mine.list()).entries, [entry]);
  const unanswered: Entry = { ...entry };
  delete unanswered.feel;
  await mine.put(unanswered);
  assert.deepEqual((await mine.list()).entries, [unanswered]);
  for (const wrong of [
    null, { ...entry, id: "1" }, { ...entry, exercise: "<b>" }, { ...entry, feel: "inna" }, { ...entry, endedAt: 8e15 },
    { ...entry, note: "x".repeat(NOTE_LIMIT + 1) },
  ]) await assert.rejects(() => mine.put(wrong as Entry), code("BAD_REQUEST"));
  await assert.rejects(() => mine.importMany(Array.from({ length: 51 }, () => entry)), code("BAD_REQUEST"));
  await assert.rejects(() => mine.setNote({ id: "5".repeat(36), note: "" }), code("BAD_REQUEST"));
});

test("an entry that is gone cannot get a note", async () => {
  await assert.rejects(() => caller("a").setNote({ id: ID, note: "x" }), code("NOT_FOUND"));
});

test("an error of the database goes out as a code alone", async () => {
  const made = { ...records().made, putEntry: async () => { throw new Error("params: moja notatka"); } } as Context["records"];
  const answer = await fetchRequestHandler({
    endpoint: "/api/trpc",
    req: new Request("https://x.test/api/trpc/practice.put", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(entry),
    }),
    router: appRouter,
    createContext: () => ({ userId: "a", records: made }),
  });
  const body = await answer.text();
  assert.equal(answer.status, 500);
  assert.match(body, /INTERNAL_SERVER_ERROR/);
  assert.ok(!body.includes("notatka") && !body.includes("stack"));
});
