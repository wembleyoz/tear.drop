// Saved conversations. Every query is limited to the user id taken from the server-side session:
// an agent session id alone never opens or changes anything.

import { and, asc, desc, eq, inArray, isNull, max } from "drizzle-orm";
import type { ChatItem, SavedConversation } from "../chat-items";
import { itemContext, seal, tearContext, titleContext, unseal, type Sealed } from "../crypto";
import { cardForUi, getCard, tearForUi } from "../deck";
import type { Entry, TurnWriter } from "../record";
import type { ConversationDetail, ConversationSummary } from "../records";
import { consentStatus, whileConsented } from "./consents";
import { db } from "./client";
import { conversationItems, conversations, tears } from "./schema";
import { queueRemovals } from "./session-removals";
import { insertTear } from "./tears";

/** What an item's encrypted payload holds, by kind. */
type Payload = { text?: string; cardId?: string; tearId?: string };

const own = (userId: string, agentSessionId: string) =>
  and(eq(conversations.userId, userId), eq(conversations.agentSessionId, agentSessionId));

/** Records that this conversation belongs to this user, if they agree to saving. */
export async function startConversation(userId: string, agentSessionId: string): Promise<boolean> {
  const started = await whileConsented(userId, async (tx) => {
    await tx.insert(conversations).values({ userId, agentSessionId }).onConflictDoNothing();
    return true;
  });
  return started ?? false;
}

async function addEntry(userId: string, conversationId: string, entry: Entry): Promise<boolean> {
  const added = await whileConsented(userId, async (tx) => {
    const [conversation] = await tx
      .select({ id: conversations.id })
      .from(conversations)
      .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
      .for("update");
    if (!conversation) return false;

    const [{ last }] = await tx
      .select({ last: max(conversationItems.position) })
      .from(conversationItems)
      .where(eq(conversationItems.conversationId, conversationId));
    const position = last === null ? 0 : last + 1;

    let payload: Payload;
    if (entry.kind === "tear") {
      // The sentence lives in tears only, so deleting the tear really removes it.
      payload = { tearId: await insertTear(tx, userId, { conversationId, sentence: entry.sentence, cardId: entry.cardId }) };
    } else {
      payload = entry.kind === "card" ? { cardId: entry.cardId } : { text: entry.text };
    }
    await tx.insert(conversationItems).values({
      conversationId,
      position,
      kind: entry.kind,
      payload: seal(JSON.stringify(payload), itemContext(conversationId, position)),
    });
    return true;
  });
  return added ?? false;
}

export async function endConversation(userId: string, conversationId: string): Promise<boolean> {
  const ended = await whileConsented(userId, async (tx) => {
    await tx
      .update(conversations)
      .set({ endedAt: new Date() })
      .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId), isNull(conversations.endedAt)));
    return true;
  });
  return ended ?? false;
}

/** A writer that also says whether the whole conversation is kept, or only its tears. `name` gives an
 *  untitled conversation the title `make` comes up with; it does nothing for one already named. */
export type AccountWriter = TurnWriter & {
  keepsConversation: boolean;
  /** The saved conversation this turn goes to, when the whole conversation is kept. */
  conversationId?: string;
  name(make: () => Promise<string | null>): Promise<void>;
};

/** For a conversation that is not on the account: its tears still go there, under the consent to
 *  saving tears, but nothing else from it is kept. */
function tearsOnly(userId: string): AccountWriter {
  return {
    keepsConversation: false,
    add: async (entry) => {
      if (entry.kind !== "tear") return false;
      const id = await whileConsented(userId, (tx) => insertTear(tx, userId, { sentence: entry.sentence, cardId: entry.cardId }));
      return id !== null;
    },
    end: async () => false,
    name: async () => {},
  };
}

async function nameOnce(userId: string, conversationId: string, make: () => Promise<string | null>): Promise<void> {
  const [found] = await db().select({ title: conversations.title }).from(conversations).where(ownById(userId, conversationId));
  if (!found || found.title) return;
  const title = await make();
  if (!title) return;
  await whileConsented(userId, (tx) =>
    tx
      .update(conversations)
      .set({ title: seal(title, titleContext(userId, conversationId)) })
      .where(and(ownById(userId, conversationId), isNull(conversations.title))),
  );
}

/** A writer for this user's turn, or null when consent does not stand. A conversation that is not on
 *  the account yet is put there when `isEmpty` confirms nothing has been said in it: saving at its
 *  start may have failed, or consent may have come after it was opened. One that has already begun
 *  stays off the account, so that it is never saved in part, but its tears go to the account. */
export async function conversationWriter(
  userId: string,
  agentSessionId: string,
  isEmpty: () => Promise<boolean>,
): Promise<AccountWriter | null> {
  if (!(await consentStatus(userId)).given) return null;
  const find = async () =>
    (await db().select({ id: conversations.id }).from(conversations).where(own(userId, agentSessionId)))[0];
  let found = await find();
  if (!found && (await isEmpty()) && (await startConversation(userId, agentSessionId))) found = await find();
  if (!found) return tearsOnly(userId);
  return {
    keepsConversation: true,
    conversationId: found.id,
    add: (entry) => addEntry(userId, found.id, entry),
    end: () => endConversation(userId, found.id),
    name: (make) => nameOnce(userId, found.id, make),
  };
}

/** Gives one of this user's conversations the name the person chose, in place of any other. False
 *  when there is no such conversation or consent to saving does not stand. */
export async function renameConversation(userId: string, conversationId: string, title: string): Promise<boolean> {
  const renamed = await whileConsented(userId, async (tx) => {
    const rows = await tx
      .update(conversations)
      .set({ title: seal(title, titleContext(userId, conversationId)) })
      .where(ownById(userId, conversationId))
      .returning({ id: conversations.id });
    return rows.length > 0;
  });
  return renamed ?? false;
}

const openTitle = (userId: string, conversationId: string, title: Sealed | null) =>
  title ? unseal(title, titleContext(userId, conversationId)) : null;

type ItemRow = typeof conversationItems.$inferSelect;

const openItem = (row: ItemRow): Payload => JSON.parse(unseal(row.payload, itemContext(row.conversationId, row.position)));

/** A conversation's items as the screen shows them. The caller has checked whose it is. */
async function readItems(userId: string, conversationId: string): Promise<ChatItem[]> {
  const rows = await db()
    .select()
    .from(conversationItems)
    .where(eq(conversationItems.conversationId, conversationId))
    .orderBy(asc(conversationItems.position));
  const savedTears = await db()
    .select()
    .from(tears)
    .where(and(eq(tears.conversationId, conversationId), eq(tears.userId, userId)));
  const tearById = new Map(savedTears.map((t) => [t.id, t]));

  return rows.flatMap((row): ChatItem[] => {
    const payload = openItem(row);
    switch (row.kind) {
      case "person":
        return [{ kind: "person", text: payload.text ?? "" }];
      case "witness":
        return [{ kind: "witness", id: `saved-${row.position}`, text: payload.text ?? "", final: true }];
      case "card": {
        const card = getCard(payload.cardId ?? "");
        return card ? [{ kind: "card", card: cardForUi(card) }] : [];
      }
      case "tear": {
        const tear = tearById.get(payload.tearId ?? "");
        if (!tear) return []; // deleted since
        const sentence = unseal(tear.sentence, tearContext(userId, tear.id));
        return [{ kind: "tear", tear: tearForUi(sentence, tear.cardId ? getCard(tear.cardId) : undefined) }];
      }
    }
  });
}

/** The saved conversation behind an agent session, or null when this user has none. */
export async function readConversation(userId: string, agentSessionId: string): Promise<SavedConversation | null> {
  const [found] = await db()
    .select({ id: conversations.id, endedAt: conversations.endedAt })
    .from(conversations)
    .where(own(userId, agentSessionId));
  if (!found) return null;
  return { id: found.id, items: await readItems(userId, found.id), ended: found.endedAt !== null };
}

const ownById = (userId: string, conversationId: string) =>
  and(eq(conversations.id, conversationId), eq(conversations.userId, userId));

/** What continuing a saved conversation needs, or null when this user has none by that id. */
export async function findToContinue(userId: string, conversationId: string) {
  const [found] = await db()
    .select({ agentSessionId: conversations.agentSessionId, endedAt: conversations.endedAt })
    .from(conversations)
    .where(ownById(userId, conversationId));
  return found ? { agentSessionId: found.agentSessionId, ended: found.endedAt !== null } : null;
}

/** One saved conversation for reading, or null when this user has none by that id. */
export async function readConversationById(userId: string, conversationId: string): Promise<ConversationDetail | null> {
  const [found] = await db()
    .select({ createdAt: conversations.createdAt, endedAt: conversations.endedAt, title: conversations.title })
    .from(conversations)
    .where(ownById(userId, conversationId));
  if (!found) return null;
  return {
    id: conversationId,
    at: found.createdAt.toISOString(),
    title: openTitle(userId, conversationId, found.title),
    ended: found.endedAt !== null,
    items: await readItems(userId, conversationId),
  };
}

/** This user's conversations that hold anything, the newest first. A conversation's card is the one
 *  its latest tear came from, or without a tear the last one drawn or opened. */
export async function listConversations(userId: string, { withTears = false } = {}): Promise<ConversationSummary[]> {
  const rows = await db()
    .select({ conversation: conversations, item: conversationItems })
    .from(conversations)
    .innerJoin(conversationItems, eq(conversationItems.conversationId, conversations.id))
    .where(eq(conversations.userId, userId))
    .orderBy(desc(conversations.createdAt), conversations.id, asc(conversationItems.position));
  const savedTears = await db()
    .select({ id: tears.id, conversationId: tears.conversationId, cardId: tears.cardId, sentence: tears.sentence })
    .from(tears)
    .where(eq(tears.userId, userId))
    .orderBy(asc(tears.createdAt));
  const latestTear = new Map(savedTears.map((t) => [t.conversationId, t]));

  const drawn = new Map<string, string>();
  const found = new Map<string, { createdAt: Date; title: Sealed | null }>();
  for (const { conversation, item } of rows) {
    found.set(conversation.id, conversation);
    if (item.kind !== "card") continue;
    const card = getCard(openItem(item).cardId ?? "");
    // Letter key cards are looked up beside the card in play, so they do not name a conversation.
    if (card && card.group !== "script") drawn.set(conversation.id, card.id);
  }
  return [...found].map(([id, { createdAt, title }]) => {
    const tear = latestTear.get(id);
    const card = getCard(tear?.cardId ?? drawn.get(id) ?? "");
    return {
      id,
      at: createdAt.toISOString(),
      title: openTitle(userId, id, title),
      cardTitle: card?.title ?? null,
      hasTear: Boolean(tear),
      // Only the diary shows the sentence, so only it pays for opening the latest tear.
      ...(withTears && {
        tear: tear
          ? tearForUi(unseal(tear.sentence, tearContext(userId, tear.id)), tear.cardId ? getCard(tear.cardId) : undefined)
          : null,
      }),
    };
  });
}

/** Deletes one conversation and queues its agent session for deletion at Anthropic. Its tears stay,
 *  no longer tied to it. False when this user has no such conversation. */
export async function deleteConversation(userId: string, conversationId: string): Promise<boolean> {
  return db().transaction(async (tx) => {
    const gone = await tx
      .delete(conversations)
      .where(ownById(userId, conversationId))
      .returning({ agentSessionId: conversations.agentSessionId, createdAt: conversations.createdAt });
    await queueRemovals(tx, gone);
    return gone.length > 0;
  });
}

/** Which of these agent sessions belong to a saved conversation, whoever's it is. Used only to keep
 *  them from the deletion of old unsaved conversations. */
export async function savedAmong(agentSessionIds: string[]): Promise<Set<string>> {
  if (!agentSessionIds.length) return new Set();
  const rows = await db()
    .select({ id: conversations.agentSessionId })
    .from(conversations)
    .where(inArray(conversations.agentSessionId, agentSessionIds));
  return new Set(rows.map((row) => row.id));
}
