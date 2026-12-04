// The queue of agent sessions to delete at Anthropic. A deletion of saved data queues its sessions
// in the same transaction, so none is forgotten if Anthropic cannot be reached right then.

import { and, asc, count, eq, isNotNull, isNull, lt, sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { db, type Transaction } from "./client";
import { sessionRemovals } from "./schema";

export async function queueRemovals(
  tx: Transaction,
  sessions: { agentSessionId: string; createdAt: Date }[],
): Promise<void> {
  if (!sessions.length) return;
  await tx
    .insert(sessionRemovals)
    .values(sessions.map((s) => ({ agentSessionId: s.agentSessionId, sessionCreatedAt: s.createdAt })))
    .onConflictDoNothing();
}

/** Queues sessions outside any transaction, for those that no account holds. */
export async function queueUnsaved(sessions: { id: string; createdAt: Date }[]): Promise<void> {
  if (!sessions.length) return;
  await db()
    .insert(sessionRemovals)
    .values(sessions.map((s) => ({ agentSessionId: s.id, sessionCreatedAt: s.createdAt })))
    .onConflictDoNothing();
}

/** Sessions still waiting, the ones not tried for longest first. */
export async function pendingRemovals(limit: number): Promise<string[]> {
  const rows = await db()
    .select({ id: sessionRemovals.agentSessionId })
    .from(sessionRemovals)
    .where(isNull(sessionRemovals.removedAt))
    .orderBy(sql`${sessionRemovals.triedAt} asc nulls first`, asc(sessionRemovals.requestedAt))
    .limit(limit);
  return rows.flatMap((row) => (row.id ? [row.id] : []));
}

export async function noteAttempt(agentSessionId: string): Promise<void> {
  await db()
    .update(sessionRemovals)
    .set({ triedAt: new Date() })
    .where(eq(sessionRemovals.agentSessionId, agentSessionId));
}

/** Anthropic no longer has this session: forget which one it was. */
export async function markRemoved(agentSessionId: string): Promise<void> {
  await db()
    .update(sessionRemovals)
    .set({ agentSessionId: null, removedAt: new Date() })
    .where(eq(sessionRemovals.agentSessionId, agentSessionId));
}

/** Drops the dates of deleted sessions that no cap looks at any more. */
export async function purgeRemoved(createdBefore: Date): Promise<void> {
  await db()
    .delete(sessionRemovals)
    .where(and(isNotNull(sessionRemovals.removedAt), lt(sessionRemovals.sessionCreatedAt, createdBefore)));
}

/** How many deleted sessions were created since each of two moments. */
export async function removedSince(hourAgo: Date, dayAgo: Date): Promise<{ hour: number; day: number }> {
  const since = (column: PgColumn, moment: Date) => sql`${column} >= ${moment.toISOString()}::timestamptz`;
  const [row] = await db()
    .select({
      hour: sql<number>`count(*) filter (where ${since(sessionRemovals.sessionCreatedAt, hourAgo)})`.mapWith(Number),
      day: count(),
    })
    .from(sessionRemovals)
    .where(and(isNotNull(sessionRemovals.removedAt), since(sessionRemovals.sessionCreatedAt, dayAgo)));
  return row;
}
