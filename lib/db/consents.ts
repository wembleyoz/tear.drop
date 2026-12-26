// Consent records. Every query is limited to the user id taken from the server-side session.

import { and, eq, isNull, like, notLike } from "drizzle-orm";
import { CONSENT_VERSION, PRACTICE_CONSENT, type ConsentStatus } from "../consent";
import { holdAccount } from "./accounts";
import { db, type Transaction } from "./client";
import { conversations, practiceEntries, tears, userConsents } from "./schema";
import { queueRemovals } from "./session-removals";

/** Whether this user agrees, now, to the current wording. Nothing may be saved without it. The version
 *  says to what: conversations and tears unless told otherwise. */
export async function consentStatus(userId: string, version = CONSENT_VERSION): Promise<ConsentStatus> {
  const [row] = await db()
    .select({ givenAt: userConsents.givenAt })
    .from(userConsents)
    .where(and(eq(userConsents.userId, userId), eq(userConsents.version, version), isNull(userConsents.withdrawnAt)))
    .limit(1);
  return { given: Boolean(row), givenAt: row?.givenAt.toISOString() ?? null };
}

/** Answers false when the account has been deleted meanwhile. */
export async function giveConsent(userId: string, version = CONSENT_VERSION): Promise<boolean> {
  return db().transaction(async (tx) => {
    if (!(await holdAccount(tx, userId))) return false;
    // The unique index allows one standing consent per version, so agreeing twice changes nothing.
    await tx.insert(userConsents).values({ userId, version }).onConflictDoNothing();
    return true;
  });
}

/** Runs a write only while this user's consent stands, and answers null without it. The consent row
 *  stays locked until the write is committed, so a withdrawal cannot slip in between: it waits, and
 *  then deletes what was just written. */
export async function whileConsented<T>(
  userId: string,
  write: (tx: Transaction) => Promise<T>,
  version = CONSENT_VERSION,
): Promise<T | null> {
  return db().transaction(async (tx) => {
    const [held] = await tx
      .select({ id: userConsents.id })
      .from(userConsents)
      .where(and(eq(userConsents.userId, userId), eq(userConsents.version, version), isNull(userConsents.withdrawnAt)))
      .for("update");
    return held ? write(tx) : null;
  });
}

/** Deletes all of a person's tears and conversations, and queues the conversations' agent sessions
 *  for deletion at Anthropic. */
export async function removeContent(tx: Transaction, userId: string): Promise<void> {
  await tx.delete(tears).where(eq(tears.userId, userId));
  // Conversation items go with their conversations (ON DELETE CASCADE).
  const gone = await tx
    .delete(conversations)
    .where(eq(conversations.userId, userId))
    .returning({ agentSessionId: conversations.agentSessionId, createdAt: conversations.createdAt });
  await queueRemovals(tx, gone);
}

/** Ends the consent to saving conversations and tears, and deletes what was saved under it: without consent there is no ground to
 *  keep this data. The consent rows stay, as the record of when it was given and withdrawn. */
export async function withdrawConsent(userId: string): Promise<void> {
  await db().transaction(async (tx) => {
    await tx
      .update(userConsents)
      .set({ withdrawnAt: new Date() })
      .where(
        and(
          eq(userConsents.userId, userId),
          isNull(userConsents.withdrawnAt),
          notLike(userConsents.version, `${PRACTICE_CONSENT}%`),
        ),
      );
    await removeContent(tx, userId);
  });
}

/** The same for the traces of exercises. Conversations and tears are left alone. */
export async function withdrawPracticeConsent(userId: string): Promise<void> {
  await db().transaction(async (tx) => {
    await tx
      .update(userConsents)
      .set({ withdrawnAt: new Date() })
      .where(
        and(
          eq(userConsents.userId, userId),
          isNull(userConsents.withdrawnAt),
          like(userConsents.version, `${PRACTICE_CONSENT}%`),
        ),
      );
    await tx.delete(practiceEntries).where(eq(practiceEntries.userId, userId));
  });
}
