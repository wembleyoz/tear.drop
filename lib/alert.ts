// A short email to the author when the site cannot start a conversation with the Witness, so a
// broken agent (as on 2026-12-13, a skill attached without the read tool) is not first found
// days later in the counters. It carries no one's data: no address, no visitor key, no session,
// no text, only what went wrong.

import { APIError } from "@anthropic-ai/sdk";
import nodemailer from "nodemailer";
import { countStep } from "./db/chat-steps";

/** How long one server instance stays quiet after an alert when the database cannot say whether
 *  today's alert has gone out already. */
const QUIET_MS = 3600_000;

/** Whether this failure should send an alert: the first one of the day in Polish time, counted in
 *  the database across every server instance. Without the database (null), at most one an hour from
 *  this instance, since a database that does not answer is itself a reason conversations fail. */
export function shouldAlert(countToday: number | null, now: number, lastSent: number | null): boolean {
  if (countToday !== null) return countToday === 1;
  return lastSent === null || now - lastSent >= QUIET_MS;
}

/** What went wrong, in words safe to send. The API's own message names a setting ("skills require the
 *  read tool"); any other error, a database one above all, may carry query parameters in its message,
 *  so only its kind and code are kept (as in lib/log.ts). */
export function describeFailure(error: unknown): string {
  if (error instanceof APIError) {
    const inner = (error.error as { error?: { message?: unknown } } | undefined)?.error?.message;
    const message = typeof inner === "string" ? inner : "";
    return `Anthropic API ${error.status ?? "bez kodu"}${message ? `: ${message.slice(0, 300)}` : ""}`;
  }
  const { name, code, cause } = (error ?? {}) as { name?: string; code?: unknown; cause?: { code?: unknown } };
  const found = code ?? cause?.code;
  return `${name ?? "nieznany błąd"}${typeof found === "string" ? ` (${found})` : ""}`;
}

export function alertMessage(failure: string, agentId: string, when: Date): { subject: string; text: string } {
  const time = when.toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" });
  return {
    subject: "Teardrop: rozmowa ze Świadkiem nie może się zacząć",
    text: [
      `${time}: strona nie mogła rozpocząć nowej rozmowy ze Świadkiem.`,
      "",
      `Błąd: ${failure}`,
      `Agent: ${agentId}`,
      "",
      "Następne takie błędy dzisiaj nie przyjdą mailem, ich liczba jest w chat_steps jako start-failed.",
      "Najpierw warto porównać historię wersji agenta z godziną błędu.",
    ].join("\n"),
  };
}

let lastSent: number | null = null;

/** Notes a failed start and, when it is the first of the day, sends the alert. Never throws: it runs
 *  after the answer, and a failed alert changes nothing for the person. Sends only in production and
 *  only when the password and the recipient are set. */
export async function alertStartFailure(error: unknown, agentId: string): Promise<void> {
  try {
    const count = await countStep("start-failed").catch(() => null);
    const now = Date.now();
    if (!shouldAlert(count, now, lastSent)) return;
    lastSent = now;
    await sendAlert(alertMessage(describeFailure(error), agentId, new Date(now)));
  } catch (failure) {
    console.error("alert failed:", (failure as Error).name ?? "unknown error");
  }
}

/** Sends one alert, in production only and only when the password and the recipient are set.
 *  Whether it was sent. */
export async function sendAlert(message: { subject: string; text: string }): Promise<boolean> {
  const password = process.env.TEARDROP_ALERT_SMTP_PASSWORD;
  const to = process.env.TEARDROP_ALERT_TO;
  if (process.env.VERCEL_ENV !== "production" || !password || !to) return false;
  const user = process.env.TEARDROP_ALERT_SMTP_USER || "hello@teardrop.in";
  const transport = nodemailer.createTransport({
    host: process.env.TEARDROP_ALERT_SMTP_HOST || "smtpout.secureserver.net",
    port: 465,
    secure: true,
    auth: { user, pass: password },
  });
  await transport.sendMail({ from: `"Teardrop" <${user}>`, to, ...message });
  return true;
}
