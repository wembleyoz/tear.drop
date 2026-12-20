// Server-side settings, read from environment variables (.env.local locally, Vercel project
// settings in production). Nothing here is ever sent to the browser.

import { MAX_MESSAGE_CHARS } from "./limits";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

function number(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export const config = {
  apiKey: () => required("ANTHROPIC_API_KEY"),
  agentId: () => required("TEARDROP_AGENT_ID"),
  environmentId: () => required("TEARDROP_ENVIRONMENT_ID"),
  /** Signs session tokens, so a browser can only continue a session this server started for it. */
  sessionSecret: () => required("TEARDROP_SESSION_SECRET"),

  /** Pooled connection, used by the app. Migrations use DATABASE_URL_UNPOOLED (drizzle.config.ts). */
  databaseUrl: () => required("DATABASE_URL"),
  /** Neon Auth of the same database branch, and the secret that signs its cached session cookie. */
  authBaseUrl: () => required("NEON_AUTH_BASE_URL"),
  authCookieSecret: () => required("NEON_AUTH_COOKIE_SECRET"),
  /** Encrypts saved private content (lib/crypto.ts): 32 random bytes, base64. */
  dataKey: () => {
    const key = Buffer.from(required("TEARDROP_DATA_KEY"), "base64");
    if (key.length !== 32) throw new Error("TEARDROP_DATA_KEY must be 32 bytes, base64 encoded");
    return key;
  },

  /** Orders the card of the day (lib/daily.ts). Keep it forever: a new value reshuffles every day, past ones too. */
  dailySeed: () => required("TEARDROP_DAILY_SEED"),

  /** Set to 0 to switch the chat off at once. The text pages for other assistants keep working. */
  chatEnabled: () => process.env.TEARDROP_CHAT_ENABLED !== "0",

  // Cost limits. Worst case per day is about sessionsPerDay x sessionBudgetCents.
  /** Hard cap per conversation, enforced by the platform (list price, in US cents). */
  sessionBudgetCents: () => Math.round(number("TEARDROP_SESSION_BUDGET_CENTS", 20)),
  /** New conversations allowed in the last hour and the last 24 hours, across all visitors. */
  sessionsPerHour: () => number("TEARDROP_SESSIONS_PER_HOUR", 20),
  sessionsPerDay: () => number("TEARDROP_SESSIONS_PER_DAY", 100),
  /** New conversations one visitor (one IP address) may begin in the last hour and the last 24 hours,
   *  so that nobody alone can use up the caps above. */
  sessionsPerVisitorHour: () => number("TEARDROP_SESSIONS_PER_VISITOR_HOUR", 5),
  sessionsPerVisitorDay: () => number("TEARDROP_SESSIONS_PER_VISITOR_DAY", 12),
  /** Accounts (user ids, comma-separated) that the per-visitor cap does not count: the author, who
   *  tests the Witness often from one network. The shared caps still hold for them. */
  uncappedUsers: () =>
    (process.env.TEARDROP_UNCAPPED_USERS ?? "").split(",").map((id) => id.trim()).filter(Boolean),
  /** Accounts (user ids, comma-separated) whose visits the daily counts leave out: the author's own,
   *  so that testing the site does not swell the funnel. */
  uncountedUsers: () =>
    (process.env.TEARDROP_UNCOUNTED_USERS ?? "").split(",").map((id) => id.trim()).filter(Boolean),
  /** Messages a person can send in one conversation. */
  maxTurns: () => number("TEARDROP_MAX_TURNS", 40),
  /** Longest message accepted, in characters. */
  maxMessageChars: () => number("TEARDROP_MAX_MESSAGE_CHARS", MAX_MESSAGE_CHARS),
};
