// The traces of exercises on the account, encrypted. Every query is limited to the user id taken from
// the server-side session, and nothing is written without the consent given for these traces.

import { and, asc, eq } from "drizzle-orm";
import { PRACTICE_CONSENT_VERSION } from "../consent";
import { practiceContext, seal, unseal } from "../crypto";
import type { Entry } from "../exercises/engine";
import { db } from "./client";
import { consentStatus, giveConsent, whileConsented } from "./consents";
import { practiceEntries } from "./schema";

const sealed = (userId: string, { id, endedAt, ...rest }: Entry) => ({
  userId,
  id,
  endedAt: new Date(endedAt),
  payload: seal(JSON.stringify(rest), practiceContext(userId, id)),
});

const opened = (userId: string, row: Pick<typeof practiceEntries.$inferSelect, "id" | "payload" | "endedAt">): Entry => ({
  ...(JSON.parse(unseal(row.payload, practiceContext(userId, row.id))) as Omit<Entry, "id" | "endedAt">),
  id: row.id,
  endedAt: row.endedAt.getTime(),
});

const mine = (userId: string, id: string) => and(eq(practiceEntries.userId, userId), eq(practiceEntries.id, id));

export const practiceConsent = (userId: string) => consentStatus(userId, PRACTICE_CONSENT_VERSION);
export const givePracticeConsent = (userId: string) => giveConsent(userId, PRACTICE_CONSENT_VERSION);
export { withdrawPracticeConsent } from "./consents";

/** Oldest first. */
export async function listEntries(userId: string): Promise<Entry[]> {
  const rows = await db().select().from(practiceEntries).where(eq(practiceEntries.userId, userId)).orderBy(asc(practiceEntries.endedAt));
  return rows.map((row) => opened(userId, row));
}

/** Keeps one entry. The same id again replaces it: an answer that got lost may be followed by another
 *  try with a longer note. False without consent. */
export async function putEntry(userId: string, entry: Entry): Promise<boolean> {
  const row = sealed(userId, entry);
  const done = await whileConsented(
    userId,
    async (tx) => {
      await tx
        .insert(practiceEntries)
        .values(row)
        .onConflictDoUpdate({
          target: [practiceEntries.userId, practiceEntries.id],
          set: { payload: row.payload, endedAt: row.endedAt },
        });
      return true;
    },
    PRACTICE_CONSENT_VERSION,
  );
  return done ?? false;
}

/** Brings entries over from a browser. One that is already there stays as it is. False without consent. */
export async function importEntries(userId: string, entries: Entry[]): Promise<boolean> {
  const done = await whileConsented(
    userId,
    async (tx) => {
      if (entries.length) await tx.insert(practiceEntries).values(entries.map((e) => sealed(userId, e))).onConflictDoNothing();
      return true;
    },
    PRACTICE_CONSENT_VERSION,
  );
  return done ?? false;
}

/** Changes the note of an entry that is still there. Never brings back a deleted one. */
export async function changeEntryNote(userId: string, id: string, note: string): Promise<"done" | "missing" | "no-consent"> {
  const done = await whileConsented(
    userId,
    async (tx) => {
      const [row] = await tx.select().from(practiceEntries).where(mine(userId, id)).for("update");
      if (!row) return "missing" as const;
      const { payload } = sealed(userId, { ...opened(userId, row), note });
      await tx.update(practiceEntries).set({ payload }).where(mine(userId, id));
      return "done" as const;
    },
    PRACTICE_CONSENT_VERSION,
  );
  return done ?? "no-consent";
}

/** Deleting needs no consent, and an entry that is already gone counts as deleted. */
export async function deleteEntry(userId: string, id: string): Promise<void> {
  await db().delete(practiceEntries).where(mine(userId, id));
}
