// Conversations that were not saved on an account are deleted at Anthropic once they are a week old.
// The browser keeps such a conversation only until its tab is closed, so after a week nobody can go
// back to it. Saved conversations stay until the person deletes them.

import { logFailure } from "./log";

export const UNSAVED_DAYS = 7;
const DAY_MS = 24 * 3600_000;
/** One look through the old sessions every few hours is enough for a week-long limit. */
const SWEEP_EVERY_MS = 6 * 3600_000;

export type OldSession = { id: string; createdAt: Date };

export type SweepDeps = {
  /** The agent's sessions created before this moment, the oldest first. */
  listCreatedBefore(before: Date): AsyncIterable<OldSession>;
  /** Which of these sessions belong to a saved conversation. */
  savedAmong(ids: string[]): Promise<Set<string>>;
  /** Puts sessions on the queue that processRemovals() works through. */
  queue(sessions: OldSession[]): Promise<void>;
};

/** Queues every session older than a week that no account holds. Answers how many were queued. */
export async function sweepUnsaved(deps: SweepDeps, now = new Date(), { cap = 1000, batch = 100 } = {}): Promise<number> {
  const before = new Date(now.getTime() - UNSAVED_DAYS * DAY_MS);
  let seen = 0;
  let queued = 0;
  let page: OldSession[] = [];
  const flush = async () => {
    if (!page.length) return;
    const saved = await deps.savedAmong(page.map((s) => s.id));
    const unsaved = page.filter((s) => !saved.has(s.id));
    if (unsaved.length) await deps.queue(unsaved);
    queued += unsaved.length;
    page = [];
  };
  for await (const session of deps.listCreatedBefore(before)) {
    // The list is asked by date, but a session is checked again here before anything is deleted.
    if (session.createdAt >= before) continue;
    page.push(session);
    if (page.length >= batch) await flush();
    if (++seen >= cap) break;
  }
  await flush();
  return queued;
}

let lastSweep = 0;

/** sweepUnsaved() at most once every few hours in one server instance. Failures are logged and
 *  tried again next time. */
export async function sweepUnsavedNow(deps: SweepDeps): Promise<void> {
  if (Date.now() - lastSweep < SWEEP_EVERY_MS) return;
  lastSweep = Date.now();
  try {
    await sweepUnsaved(deps);
  } catch (error) {
    lastSweep = 0;
    logFailure("finding unsaved conversations to delete", error);
  }
}
