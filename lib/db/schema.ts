// Database schema. Change it here, then run `npm run db:generate` and `npm run db:migrate`.
//
// user_id is the id of the Neon Auth user. Neon Auth keeps its own tables in the neon_auth schema,
// managed by Neon, so there is no foreign key into it and deleting an account removes these rows
// in application code.
//
// Columns of type Sealed hold private content encrypted by the application (lib/crypto.ts).
// The database never sees that content in clear text.

import { sql } from "drizzle-orm";
import { date, index, integer, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import type { Sealed } from "../crypto";

const moment = (name: string) => timestamp(name, { withTimezone: true });

/** Explicit consent to saving (GDPR art. 9). Rows are kept after withdrawal, as the record of it. */
export const userConsents = pgTable(
  "user_consents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    /** Which wording of the consent screen the person agreed to. */
    version: text("version").notNull(),
    givenAt: moment("given_at").notNull().defaultNow(),
    withdrawnAt: moment("withdrawn_at"),
  },
  (t) => [
    index("user_consents_user_given_idx").on(t.userId, t.givenAt),
    uniqueIndex("user_consents_active_idx").on(t.userId, t.version).where(sql`${t.withdrawnAt} is null`),
  ],
);

export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    agentSessionId: text("agent_session_id").notNull().unique(),
    createdAt: moment("created_at").notNull().defaultNow(),
    endedAt: moment("ended_at"),
    /** A few words naming the conversation, given by Claude after its first message. */
    title: text("title").$type<Sealed>(),
  },
  (t) => [index("conversations_user_created_idx").on(t.userId, t.createdAt)],
);

export const itemKind = pgEnum("conversation_item_kind", ["person", "witness", "card", "tear"]);

export const conversationItems = pgTable(
  "conversation_items",
  {
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    kind: itemKind("kind").notNull(),
    /** Encrypted JSON. A tear item points at its row in tears and does not repeat the sentence. */
    payload: text("payload").$type<Sealed>().notNull(),
    createdAt: moment("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.conversationId, t.position] })],
);

/** A tear keeps the sentence, the card id and the Light the person recognized in it. The card's texts
 *  are read from the deck. */
export const tears = pgTable(
  "tears",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    conversationId: uuid("conversation_id").references(() => conversations.id, { onDelete: "set null" }),
    sentence: text("sentence").$type<Sealed>().notNull(),
    /** Empty when the tear came without a card. */
    cardId: text("card_id"),
    /** The qualities of the card's Light the person marked as recognized in this tear, as an
     *  encrypted JSON list. Empty until they mark one. */
    recognized: text("recognized").$type<Sealed>(),
    createdAt: moment("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("tears_user_created_idx").on(t.userId, t.createdAt),
    index("tears_conversation_idx").on(t.conversationId),
  ],
);

/** The traces left after exercises (/cwiczenia), kept only under their own consent. The id is given
 *  in the browser when the exercise begins, so it is unique per person and no more. */
export const practiceEntries = pgTable(
  "practice_entries",
  {
    userId: text("user_id").notNull(),
    id: uuid("id").notNull(),
    /** Encrypted JSON: the exercise, its length, the answer about attention and the note. */
    payload: text("payload").$type<Sealed>().notNull(),
    endedAt: moment("ended_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.id] })],
);

/** Agent sessions waiting to be deleted at Anthropic. Nothing here points at a person. Once a
 *  session is deleted its id is cleared and only the dates stay, for about a day, so that the caps
 *  on new conversations still count it. */
export const sessionRemovals = pgTable(
  "session_removals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agentSessionId: text("agent_session_id").unique(),
    sessionCreatedAt: moment("session_created_at").notNull(),
    requestedAt: moment("requested_at").notNull().defaultNow(),
    triedAt: moment("tried_at"),
    removedAt: moment("removed_at"),
  },
  (t) => [index("session_removals_created_idx").on(t.sessionCreatedAt)],
);

/** How many conversations began each day (Polish time), and from which campaign: the utm_source
 *  and utm_campaign of the address the person came in by, empty without one. Only counts: nothing
 *  here points at a person or a conversation. Kept for measuring campaigns, also after the
 *  conversations themselves are deleted. */
export const conversationDays = pgTable(
  "conversation_days",
  {
    day: date("day").notNull(),
    source: text("source").notNull().default(""),
    campaign: text("campaign").notNull().default(""),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.day, t.source, t.campaign] })],
);

/** New conversations per visitor, for the per-address cap that keeps one visitor (or one bot) from
 *  using up the shared caps. The key is an HMAC of the IP address with the server's secret, never the
 *  address itself, and rows are deleted after a day. */
export const sessionStarts = pgTable(
  "session_starts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    visitor: text("visitor").notNull(),
    startedAt: moment("started_at").notNull().defaultNow(),
  },
  (t) => [index("session_starts_visitor_idx").on(t.visitor, t.startedAt)],
);

/** How often each step on the way into a conversation happened each day (Polish time), the full
 *  list in BROWSER_STEPS (lib/db/chat-steps.ts): among them the front page opened and its questions
 *  reached, the consent to the conversation shown, put off ("Nie teraz") or given, the first
 *  message of a new conversation sent, the Witness's first answer to it arrived, the
 *  conversation's first tear, an error shown in a conversation, and a start refused by the bot
 *  check or the per-address cap. Only counts, nothing that points at a person. Shows where people
 *  stop before the Witness answers them. */
export const chatSteps = pgTable(
  "chat_steps",
  {
    day: date("day").notNull(),
    step: text("step").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.day, t.step] })],
);
