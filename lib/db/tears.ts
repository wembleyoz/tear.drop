// Saved tears: the sentence and the recognized Light, encrypted, and the card id. Every query is
// limited to the user id taken from the server-side session.

import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";
import { itemContext, recognizedContext, seal, tearContext, unseal, type Sealed } from "../crypto";
import { getCard, tearForUi } from "../deck";
import { readRecognized } from "../light";
import type { AccountTear } from "../records";
import type { ImportedTear } from "../tear-import";
import { db, type Transaction } from "./client";
import { whileConsented } from "./consents";
import { conversationItems, conversations, tears } from "./schema";

type NewTear = {
  sentence: string;
  cardId: string | null;
  conversationId?: string;
  createdAt?: Date;
  recognized?: string[];
};

const sealRecognized = (list: string[] | undefined, userId: string, tearId: string) =>
  list?.length ? seal(JSON.stringify(list), recognizedContext(userId, tearId)) : null;

function openRecognized(sealed: Sealed | null, userId: string, tearId: string): string[] {
  if (!sealed) return [];
  const list: unknown = JSON.parse(unseal(sealed, recognizedContext(userId, tearId)));
  return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [];
}

export async function insertTear(tx: Transaction, userId: string, tear: NewTear): Promise<string> {
  const id = randomUUID();
  const { recognized, ...rest } = tear;
  await tx.insert(tears).values({
    ...rest,
    id,
    userId,
    sentence: seal(tear.sentence, tearContext(userId, id)),
    recognized: sealRecognized(recognized, userId, id),
  });
  return id;
}

/** Adds tears brought over from a browser. A tear already there (same moment, same sentence) is not
 *  added again, so a repeated request does no harm. Answers null without consent. */
export async function importTears(userId: string, list: ImportedTear[]): Promise<number | null> {
  return whileConsented(userId, async (tx) => {
    if (!list.length) return 0;
    const there = await tx
      .select({ id: tears.id, sentence: tears.sentence, createdAt: tears.createdAt })
      .from(tears)
      .where(and(eq(tears.userId, userId), inArray(tears.createdAt, list.map((t) => t.createdAt))));
    const key = (at: Date, sentence: string) => `${at.getTime()} ${sentence}`;
    const seen = new Set(there.map((t) => key(t.createdAt, unseal(t.sentence, tearContext(userId, t.id)))));
    let added = 0;
    for (const tear of list) {
      if (seen.has(key(tear.createdAt, tear.sentence))) continue;
      seen.add(key(tear.createdAt, tear.sentence));
      await insertTear(tx, userId, tear);
      added++;
    }
    return added;
  });
}

/** This user's tears, the newest first, each shown with its card's texts from the deck. */
export async function listTears(userId: string): Promise<AccountTear[]> {
  const rows = await db().select().from(tears).where(eq(tears.userId, userId)).orderBy(desc(tears.createdAt));
  return rows.map((row) => ({
    id: row.id,
    at: row.createdAt.toISOString(),
    conversationId: row.conversationId,
    tear: tearForUi(
      unseal(row.sentence, tearContext(userId, row.id)),
      row.cardId ? getCard(row.cardId) : undefined,
    ),
    recognized: openRecognized(row.recognized, userId, row.id),
  }));
}

/** Sets which qualities of the card's Light the person recognized in their tear, replacing what was
 *  marked before; an empty list clears it. Only the card's own qualities are taken. */
export async function setRecognized(
  userId: string,
  tearId: string,
  value: unknown,
): Promise<"done" | "missing" | "invalid" | "no-consent"> {
  const result = await whileConsented(userId, async (tx) => {
    const mine = and(eq(tears.id, tearId), eq(tears.userId, userId));
    const [tear] = await tx.select({ cardId: tears.cardId }).from(tears).where(mine).for("update");
    if (!tear) return "missing" as const;
    const read = readRecognized(value, tear.cardId);
    if (!read || read.foreign) return "invalid" as const;
    await tx.update(tears).set({ recognized: sealRecognized(read.recognized, userId, tearId) }).where(mine);
    return "done" as const;
  });
  return result ?? "no-consent";
}

/** Deletes one tear and its place in the saved conversation. False when this user has no such tear. */
export async function deleteTear(userId: string, tearId: string): Promise<boolean> {
  return db().transaction(async (tx) => {
    const mine = and(eq(tears.id, tearId), eq(tears.userId, userId));
    const [tear] = await tx.select({ conversationId: tears.conversationId }).from(tears).where(mine);
    if (!tear) return false;
    const { conversationId } = tear;
    if (conversationId) {
      // Held, so that a turn being saved right now does not write between the two deletions.
      await tx.select({ id: conversations.id }).from(conversations).where(eq(conversations.id, conversationId)).for("update");
      const items = await tx
        .select({ position: conversationItems.position, payload: conversationItems.payload })
        .from(conversationItems)
        .where(and(eq(conversationItems.conversationId, conversationId), eq(conversationItems.kind, "tear")));
      for (const item of items) {
        const payload: { tearId?: string } = JSON.parse(unseal(item.payload, itemContext(conversationId, item.position)));
        if (payload.tearId !== tearId) continue;
        await tx
          .delete(conversationItems)
          .where(and(eq(conversationItems.conversationId, conversationId), eq(conversationItems.position, item.position)));
      }
    }
    await tx.delete(tears).where(mine);
    return true;
  });
}
