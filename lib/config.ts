// Server-side settings, read from environment variables (.env.local locally, Vercel project
// settings in production). Nothing here is ever sent to the browser.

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

  /** Set to 0 to switch the chat off at once. The text pages for other assistants keep working. */
  chatEnabled: () => process.env.TEARDROP_CHAT_ENABLED !== "0",

  // Cost limits. Worst case per day is about sessionsPerDay x sessionBudgetCents.
  /** Hard cap per conversation, enforced by the platform (list price, in US cents). */
  sessionBudgetCents: () => Math.round(number("TEARDROP_SESSION_BUDGET_CENTS", 20)),
  /** New conversations allowed in the last hour and the last 24 hours, across all visitors. */
  sessionsPerHour: () => number("TEARDROP_SESSIONS_PER_HOUR", 20),
  sessionsPerDay: () => number("TEARDROP_SESSIONS_PER_DAY", 100),
  /** Messages a person can send in one conversation. */
  maxTurns: () => number("TEARDROP_MAX_TURNS", 40),
  /** Longest message accepted, in characters. */
  maxMessageChars: () => number("TEARDROP_MAX_MESSAGE_CHARS", 2000),
};
