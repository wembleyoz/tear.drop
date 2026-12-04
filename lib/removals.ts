// Works through the queue of agent sessions to delete at Anthropic. It runs after a response has
// gone out: after a deletion, and again after later requests until nothing is left waiting.

import { markRemoved, noteAttempt, pendingRemovals, purgeRemoved, removedSince } from "./db/session-removals";
import { logFailure } from "./log";
import { removeSession, type SessionsApi } from "./session-removal";

/** The caps look back one day. The extra hour covers clocks that differ a little. */
const KEPT_MS = 25 * 3600_000;
const BATCH = 50;
const COUNT_WAIT_MS = 3000;

const hasDatabase = () => Boolean(process.env.DATABASE_URL);

export async function processRemovals(api: SessionsApi, budgetMs = 40_000): Promise<void> {
  if (!hasDatabase()) return;
  const deadline = Date.now() + budgetMs;
  try {
    await purgeRemoved(new Date(Date.now() - KEPT_MS));
    for (const id of await pendingRemovals(BATCH)) {
      if (Date.now() > deadline) break;
      await noteAttempt(id);
      try {
        await removeSession(api, id);
        await markRemoved(id);
      } catch (error) {
        logFailure("deleting an agent session", error);
      }
    }
  } catch (error) {
    logFailure("working through session deletions", error);
  }
}

/** Deleted sessions no longer show in Anthropic's list, so the caps add them from our own record.
 *  Without a database, or when it is slow, they count as none: the chat goes on. */
export async function removedCounts(hourAgo: Date, dayAgo: Date): Promise<{ hour: number; day: number }> {
  const none = { hour: 0, day: 0 };
  if (!hasDatabase()) return none;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLong = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Counting took too long")), COUNT_WAIT_MS);
  });
  try {
    return await Promise.race([removedSince(hourAgo, dayAgo), tooLong]);
  } catch (error) {
    logFailure("counting deleted sessions", error);
    return none;
  } finally {
    clearTimeout(timer);
  }
}
