"use client";

// The exercises as this browser keeps them: the entries and the session under way, and as the account
// keeps them, when its owner agreed to that. One store for the page; the rules are in
// lib/exercises/engine.ts. The session under way never leaves the browser.

import { useSyncExternalStore } from "react";
import { forget, readStored, store } from "@/lib/browser-store";
import { PRACTICE_CONSENT_VERSION } from "@/lib/consent";
import * as engine from "@/lib/exercises/engine";
import type { Choice, Entry, Feel, Session } from "@/lib/exercises/engine";
import { MAX_ENTRIES_PER_REQUEST, readEntry } from "@/lib/exercises/incoming";
import { rosette } from "@/lib/exercises/rosette";
import { api, codeOf } from "@/lib/trpc/client";
import { keepScreenOn, letScreenSleep, planStrikes, silence, wakeSound, type Strike } from "./bell";

export const path = engine.checkPath(rosette);

const ENTRIES_KEY = "teardrop-exercises";
const SESSION_KEY = "teardrop-exercise-session";

/** ms in which the last bell dies away. */
const LAST_BELL = 6000;

export type Practice = {
  /** False on the server, and until all the entries there are to show are read. */
  loaded: boolean;
  /** Those on the account and those in this browser, each once. */
  entries: Entry[];
  /** Those in this browser, once they are read. */
  local: Entry[];
  read: boolean;
  /** Who is signed in: null for nobody, undefined until that is known. */
  owner: string | null | undefined;
  /** What the owner's account answered. */
  account: { consent: boolean; entries: Entry[] } | null;
  /** Why the account's entries could not be read. */
  problem: string;
  session: Session | null;
  /** The moment the session is shown at. */
  now: number;
};

const EMPTY: Practice = {
  loaded: false, entries: [], local: [], read: false, owner: undefined, account: null, problem: "", session: null, now: 0,
};
let state = EMPTY;
const listeners = new Set<() => void>();

function set(change: Partial<Practice>) {
  state = { ...state, ...change };
  if ("local" in change || "account" in change || "owner" in change) {
    const { local, account, owner, read } = state;
    const known = account?.entries ?? [];
    const ids = new Set(known.map((e) => e.id));
    state.entries = [...known, ...local.filter((e) => !ids.has(e.id))];
    state.loaded = read && (owner === null || account !== null);
  }
  listeners.forEach((listener) => listener());
}

function readJson(key: string): unknown {
  try {
    return JSON.parse(readStored("local", key) ?? "null");
  } catch {
    return null;
  }
}

/** Everything under the key, also what this version does not understand, so that it is written back. */
function stored(): unknown[] {
  const found = readJson(ENTRIES_KEY);
  return Array.isArray(found) ? found : [];
}

const readEntries = () => stored().filter(engine.isEntry);

/** Whether the browser kept it. An entry is not held in memory instead: it would seem kept, and then be gone. */
function write(all: unknown[]): boolean {
  try {
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(all));
  } catch {
    return false;
  }
  set({ local: readEntries() });
  return true;
}

const idOf = (x: unknown) => (x as { id?: unknown } | null)?.id;

function keepSession(session: Session | null, now = Date.now()) {
  if (session) store("local", SESSION_KEY, JSON.stringify(session));
  else forget("local", SESSION_KEY);
  set({ session, now });
}

function load() {
  const found = engine.restore(path, readJson(SESSION_KEY), Date.now());
  set({ read: true, local: readEntries() });
  // Written back at once, so that a second reload finds the pause and not the running clock.
  keepSession(found);
}

function onStorage(e: StorageEvent) {
  if (e.key === ENTRIES_KEY || e.key === null) set({ local: readEntries() });
}

function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  if (!state.read) load();
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener("storage", onStorage);
  };
}

export const usePractice = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);

// The session.

/** The strikes still ahead: loud at both ends, quiet where a step changes. */
function strikesAhead(session: Session): Strike[] {
  const exercise = engine.exerciseOf(path, session.exercise);
  if (!exercise || session.state !== "running") return [];
  const elapsed = session.seconds * 1000 - (session.endsAt - Date.now());
  const moments = engine.boundaries(exercise, session.seconds);
  return moments
    .map((at, i) => ({ after: Math.max(0, at - elapsed), loud: i === 0 || i === moments.length - 1, missed: at < elapsed - 500 }))
    .filter((s) => !s.missed);
}

function run(session: Session) {
  keepSession(session);
  planStrikes(() => strikesAhead(session));
  void keepScreenOn();
}

function rest() {
  silence();
  letScreenSleep();
}

export function start(choice: Choice): void {
  if (!state.loaded || state.session) return;
  wakeSound();
  run(engine.begin(path, choice, crypto.randomUUID(), Date.now()));
}

export function pauseSession(): void {
  if (state.session?.state !== "running") return;
  rest();
  keepSession(engine.pause(state.session, Date.now()));
}

export function resumeSession(): void {
  if (state.session?.state !== "paused") return;
  wakeSound();
  run(engine.resume(state.session, Date.now()));
}

/** Leaves nothing behind. */
export function quit(): void {
  rest();
  keepSession(null);
}

/** Moves the clock on the screen, and the session to its rating when the time is up. */
export function tick(): void {
  if (state.session?.state !== "running") return;
  const now = Date.now();
  const next = engine.settle(state.session, now);
  if (next === state.session) return set({ now });
  // The last bell is left to ring out. After a sleep, in which the audio clock stood still, the bells
  // left over would ring late, over whatever is on the screen by then.
  if (now - state.session.endsAt > LAST_BELL) silence();
  letScreenSleep();
  keepSession(next, now);
}

/** Back in sight: the audio clock may have stood still meanwhile, so the bells are planned again. */
export function backInSight(): void {
  tick();
  if (state.session?.state !== "running") return;
  const session = state.session;
  planStrikes(() => strikesAhead(session));
  void keepScreenOn();
}

export function draft(note: string): void {
  if (state.session) keepSession(engine.withDraft(state.session, note));
}

/** The entry this rating would leave. */
const entryOf = (feel?: Feel) => (state.session ? engine.entryFrom(state.session, feel) : null);

// Keeping entries: on the account once its owner agreed to that, otherwise in this browser. Every
// change answers an empty string when it was kept, otherwise what to tell the person.

const NOT_HERE = "Przeglądarka nie zapisała zmiany. Spróbuj jeszcze raz.";
const NO_ANSWER = "Nie udało się teraz połączyć z kontem. Nic nie zginęło, spróbuj jeszcze raz za chwilę.";
const SIGN_IN = "Logowanie wygasło. Zaloguj się ponownie, a potem spróbuj jeszcze raz.";
const NOT_SAVING = "Zapis na koncie jest teraz wyłączony. Spróbuj jeszcze raz.";

const here = (kept: boolean) => (kept ? "" : NOT_HERE);
const keepsOnAccount = () => state.account !== null && state.account.consent;
export const isOnAccount = (id: string) => state.account?.entries.some((e) => e.id === id) ?? false;

/** Runs a change on the account, and then the same change on the copy the page holds. */
async function onAccount(send: () => Promise<unknown>, change: (entries: Entry[]) => Entry[]): Promise<string> {
  const { owner } = state;
  try {
    await send();
  } catch (error) {
    const code = codeOf(error);
    if (code === "FORBIDDEN" || code === "NOT_FOUND") await refresh();
    return code === "UNAUTHORIZED" ? SIGN_IN : code === "FORBIDDEN" ? NOT_SAVING : NO_ANSWER;
  }
  writes++;
  if (state.owner === owner && state.account) set({ account: { ...state.account, entries: change(state.account.entries) } });
  return "";
}

const without = (ids: string[]) => (entries: Entry[]) => entries.filter((e) => !ids.includes(e.id));
const withThis = (entry: Entry) => (entries: Entry[]) => [...without([entry.id])(entries), entry];

async function keep(entry: Entry, onTheAccount: boolean): Promise<string> {
  if (onTheAccount) return onAccount(() => api.practice.put.mutate(entry), withThis(entry));
  const all = stored();
  return here(all.some((x) => idOf(x) === entry.id) || write([...all, entry]));
}

/** Leaves the entry this rating makes, and says so before the session closes. When it was not kept, the
 *  session and its note stay. */
export async function rate(feel: Feel | undefined, onKept: () => void): Promise<string> {
  const entry = entryOf(feel);
  if (!entry || !state.loaded) return NO_ANSWER;
  const problem = await keep(entry, keepsOnAccount());
  if (!problem) {
    onKept();
    if (state.session?.id === entry.id) keepSession(null);
  }
  return problem;
}

// The journal.

export async function changeNote(id: string, text: string): Promise<string> {
  const note = text.trim().slice(0, engine.NOTE_LIMIT);
  if (isOnAccount(id)) {
    return onAccount(
      () => api.practice.setNote.mutate({ id, note }),
      (entries) => entries.map((e) => (e.id === id ? { ...e, note } : e)),
    );
  }
  return here(write(stored().map((x) => (engine.isEntry(x) && x.id === id ? { ...x, note } : x))));
}

/** From wherever it is, also from both places. */
export async function removeEntry(id: string): Promise<string> {
  if (isOnAccount(id)) {
    const problem = await onAccount(() => api.practice.remove.mutate({ id }), without([id]));
    if (problem) return problem;
  }
  const all = stored();
  return all.some((x) => idOf(x) === id) ? here(write(all.filter((x) => idOf(x) !== id))) : "";
}

/** Back to where it was: one that was only in this browser does not go to the account by itself. */
export const putBack = (entry: Entry, wasOnAccount: boolean): Promise<string> => keep(entry, wasOnAccount);

// The account.

let asked = 0;
let writes = 0;

/** Whose traces to show: a user's id, or null for nobody signed in. Called whenever the page is shown,
 *  so what was changed elsewhere meanwhile is read again. */
export function follow(owner: string | null): void {
  if (owner !== state.owner) {
    asked++;
    set({ owner, account: null, problem: "" });
  }
  if (owner) void refresh();
}

export async function refresh(): Promise<void> {
  const { owner } = state;
  if (!owner) return;
  const turn = ++asked;
  const before = writes;
  if (state.problem) set({ problem: "" });
  try {
    const { consent, entries } = await api.practice.list.query();
    if (turn !== asked) return;
    // Asked before the last change was kept: the answer would take it back from the screen.
    if (before !== writes) return refresh();
    set({ account: { consent: consent.given, entries } });
  } catch (error) {
    // What was read before stays when only a later reading fails.
    if (turn === asked && !state.account) set({ problem: codeOf(error) === "UNAUTHORIZED" ? SIGN_IN : NO_ANSWER });
  }
}

export async function agreeToAccount(): Promise<string> {
  const problem = await onAccount(
    () => api.practice.giveConsent.mutate({ accepted: true, version: PRACTICE_CONSENT_VERSION }),
    (entries) => entries,
  );
  if (!problem && state.account) set({ account: { ...state.account, consent: true } });
  return problem;
}

/** The entries of this browser that the account would take, also those it has already: an answer that
 *  got lost leaves a copy here. */
export const movable = (local: Entry[]) => local.filter((e) => readEntry(e));

/** Moves them to the account, part by part. Only what the server confirmed leaves the browser. */
export async function moveToAccount(): Promise<string> {
  const all = movable(state.local);
  for (let from = 0; from < all.length; from += MAX_ENTRIES_PER_REQUEST) {
    const part = all.slice(from, from + MAX_ENTRIES_PER_REQUEST);
    const problem = await onAccount(() => api.practice.importMany.mutate(part), (entries) => part.reduce(engine.withEntry, entries));
    if (problem) return problem;
    // A note changed meanwhile in another tab is not thrown away.
    const sent = new Map(part.map((e) => [e.id, e.note]));
    write(stored().filter((x) => !(engine.isEntry(x) && sent.get(x.id) === x.note)));
  }
  return "";
}
