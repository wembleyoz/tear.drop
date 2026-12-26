// Everything about one account at once: to hand it to its owner, or to delete it.

import { asc, eq } from "drizzle-orm";
import { readAccount, removeAccount } from "./accounts";
import { db } from "./client";
import { removeContent } from "./consents";
import { listConversations, readConversationById } from "./conversations";
import { listEntries } from "./practice";
import { conversations, practiceEntries, userConsents } from "./schema";
import { listTears } from "./tears";

/** All of a person's data, decrypted, as the downloaded file holds it. */
export async function exportData(userId: string) {
  const account = await readAccount(userId);
  const consents = await db()
    .select({ version: userConsents.version, givenAt: userConsents.givenAt, withdrawnAt: userConsents.withdrawnAt })
    .from(userConsents)
    .where(eq(userConsents.userId, userId))
    .orderBy(asc(userConsents.givenAt));

  const rows = await db()
    .select()
    .from(conversations)
    .where(eq(conversations.userId, userId))
    .orderBy(asc(conversations.createdAt));
  const cards = new Map((await listConversations(userId)).map((c) => [c.id, c.cardTitle]));
  const saved = [];
  for (const row of rows) {
    const read = await readConversationById(userId, row.id);
    const items = read?.items ?? [];
    saved.push({
      id: row.id,
      agentSessionId: row.agentSessionId,
      createdAt: row.createdAt,
      endedAt: row.endedAt,
      title: read?.title ?? null,
      card: cards.get(row.id) ?? null,
      items: items.map((item) => {
        if (item.kind === "witness") return { kind: item.kind, text: item.text };
        if (item.kind === "card") return { kind: item.kind, cardId: item.card.id, cardTitle: item.card.title };
        return item;
      }),
    });
  }

  const tears = (await listTears(userId)).map((t) => ({
    id: t.id,
    createdAt: t.at,
    conversationId: t.conversationId,
    ...t.tear,
    recognizedLight: t.recognized,
  }));

  const practice = (await listEntries(userId)).map(({ endedAt, ...e }) => ({ ...e, endedAt: new Date(endedAt).toISOString() }));

  return {
    exportedAt: new Date().toISOString(),
    note:
      "Dane zapisane przez stronę Teardrop na tym koncie. Zapis rozmów po stronie Anthropic nie jest częścią tego pliku.",
    account: account.profile,
    signIns: account.signIns,
    consents,
    conversations: saved,
    tears,
    practice,
  };
}

/** Deletes the account and everything kept for it, consent records included. The conversations'
 *  agent sessions are queued for deletion at Anthropic. */
export async function deleteAccountData(userId: string, email: string): Promise<void> {
  await db().transaction(async (tx) => {
    // The account first: from here on it cannot give consent again. Then the consents, which waits
    // for any turn being saved right now, so the deletion of content catches what it wrote.
    await removeAccount(tx, userId, email);
    await tx.delete(userConsents).where(eq(userConsents.userId, userId));
    await removeContent(tx, userId);
    await tx.delete(practiceEntries).where(eq(practiceEntries.userId, userId));
  });
}
