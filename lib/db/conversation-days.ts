// The daily count of conversations begun, per campaign. See conversationDays in schema.ts.

import { desc, gte, sql } from "drizzle-orm";
import type { Campaign } from "../campaign";
import { db } from "./client";
import { conversationDays } from "./schema";
import { countsHere } from "../counting";

/** Adds one conversation to today's count, the day taken in Polish time (only in production). */
export async function countConversation({ source, campaign }: Campaign): Promise<void> {
  if (!countsHere()) return;
  await db()
    .insert(conversationDays)
    .values({ day: sql`(now() at time zone 'Europe/Warsaw')::date`, source, campaign, count: 1 })
    .onConflictDoUpdate({
      target: [conversationDays.day, conversationDays.source, conversationDays.campaign],
      set: { count: sql`${conversationDays.count} + 1` },
    });
}

/** The counts from a day on, the newest first. */
export const conversationsSince = (day: string) =>
  db().select().from(conversationDays).where(gte(conversationDays.day, day)).orderBy(desc(conversationDays.day));
