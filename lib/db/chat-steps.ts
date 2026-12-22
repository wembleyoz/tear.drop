// The daily count of steps on the way into a conversation. See chatSteps in schema.ts.

import { sql } from "drizzle-orm";
import { db } from "./client";
import { chatSteps } from "./schema";
import { countsHere } from "../counting";

/** Steps the browser reports: the front page opened, its questions ("Zanim wejdziesz") reached on
 *  the screen, and its three buttons into the conversation clicked ("whisper-clicked" at the top,
 *  "talk-clicked-mid" in the middle, "talk-clicked-end" at the end, each at most once a tab, from
 *  2026-12-22); an empty new conversation opened, someone arriving by the front page's "Szepnij
 *  słowo", the person beginning to type in the empty box themselves (each at most once a tab,
 *  nothing of what they type), a starter picked; the consent to the conversation shown, put
 *  off, given; the first message of a new conversation sent, the Witness's first answer to it
 *  arrived, the conversation's first tear; an error shown in the conversation.
 *  "invite-shown" (the front page's question greeting someone above the empty box) is no longer
 *  reported since 2026-12-15, when "Szepnij słowo" began to fill the box; it stays for its old rows. */
export const BROWSER_STEPS = [
  "landing-shown",
  "faq-reached",
  "whisper-clicked",
  "talk-clicked-mid",
  "talk-clicked-end",
  "chat-opened",
  "whisper-arrived",
  "invite-shown",
  "starter-picked",
  "typing-started",
  "consent-shown",
  "consent-later",
  "consent-given",
  "first-message",
  "first-reply",
  "first-tear",
  "chat-error",
] as const;
export type BrowserStep = (typeof BROWSER_STEPS)[number];
/** Steps the server notes when it refuses to start a conversation, or fails to (see lib/alert.ts). */
export type ServerStep = "refused-bot" | "refused-cap" | "start-failed";
export type ChatStep = BrowserStep | ServerStep;

export const isBrowserStep = (value: unknown): value is BrowserStep =>
  (BROWSER_STEPS as readonly unknown[]).includes(value);

/** The name a step is counted under: a browser step of someone who came in by a campaign carries its
 *  source ("chat-opened:facebook"), so the way in from an ad can be told from the rest. */
export function countedName(step: ChatStep, source = ""): string {
  return source ? `${step}:${source}` : step;
}

/** Adds one to today's count of a step, the day taken in Polish time, and returns the new count
 *  (0 outside production, where nothing is counted).
 *  `source` is a clean campaign tag (see cleanTag) or empty. */
export async function countStep(step: ChatStep, source = ""): Promise<number> {
  if (!countsHere()) return 0;
  const [row] = await db()
    .insert(chatSteps)
    .values({ day: sql`(now() at time zone 'Europe/Warsaw')::date`, step: countedName(step, source), count: 1 })
    .onConflictDoUpdate({ target: [chatSteps.day, chatSteps.step], set: { count: sql`${chatSteps.count} + 1` } })
    .returning({ count: chatSteps.count });
  return row?.count ?? 0;
}
