// The daily count of steps on the way into a first conversation. See chatSteps in schema.ts.

import { sql } from "drizzle-orm";
import { db } from "./client";
import { chatSteps } from "./schema";

/** Steps the browser reports: the consent to the conversation shown, put off, given. */
export const BROWSER_STEPS = ["consent-shown", "consent-later", "consent-given"] as const;
/** Steps the server notes when it refuses to start a conversation. */
export type ServerStep = "refused-bot" | "refused-cap";
export type ChatStep = (typeof BROWSER_STEPS)[number] | ServerStep;

export const isBrowserStep = (value: unknown): value is (typeof BROWSER_STEPS)[number] =>
  (BROWSER_STEPS as readonly unknown[]).includes(value);

/** Adds one to today's count of a step, the day taken in Polish time. */
export async function countStep(step: ChatStep): Promise<void> {
  await db()
    .insert(chatSteps)
    .values({ day: sql`(now() at time zone 'Europe/Warsaw')::date`, step, count: 1 })
    .onConflictDoUpdate({ target: [chatSteps.day, chatSteps.step], set: { count: sql`${chatSteps.count} + 1` } });
}
