// The funnel from chat_steps, read only: each step summed over a span of days, one column per
// campaign source ("-" is everyone who came without one). Only counts are read, nothing else.
//
// Production is the Neon branch main; .env.local points at dev, so pass main's address:
//   DATABASE_URL="$(neon connection-string main --project-id steep-poetry-90864965 --pooled)" node scripts/funnel.mjs 2026-12-17
//   DATABASE_URL="$(neon connection-string main --project-id steep-poetry-90864965 --pooled)" node scripts/funnel.mjs 2026-12-17 2026-12-23
//
// Steps counted once a tab (landing-shown, faq-reached, the three *-clicked buttons, chat-opened, whisper-arrived,
// typing-started) share one unit and can be compared. The front page steps exist from 2026-12-16 on.

import pg from "pg";

const ORDER = [
  "landing-shown",
  "faq-reached",
  "whisper-clicked",
  "talk-clicked-mid",
  "talk-clicked-end",
  "whisper-arrived",
  "chat-opened",
  "starter-picked",
  "typing-started",
  "consent-shown",
  "consent-later",
  "consent-given",
  "first-message",
  "first-reply",
  "first-tear",
  "chat-error",
  "refused-bot",
  "refused-cap",
  "start-failed",
];

const [from, to] = process.argv.slice(2);
if (!/^\d{4}-\d{2}-\d{2}$/.test(from ?? "") || (to && !/^\d{4}-\d{2}-\d{2}$/.test(to))) {
  console.error("Podaj dzień początku (RRRR-MM-DD), a jeśli trzeba, dzień końca.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query("begin read only");
  const { rows } = await client.query(
    `select split_part(step, ':', 1) as step, coalesce(nullif(split_part(step, ':', 2), ''), '-') as source,
            sum(count)::int as n
       from chat_steps
      where day >= $1::date and day <= coalesce($2::date, (now() at time zone 'Europe/Warsaw')::date)
      group by 1, 2`,
    [from, to ?? null],
  );
  const sources = [...new Set(rows.map((r) => r.source))].sort((a, b) => (a === "-" ? -1 : b === "-" ? 1 : a.localeCompare(b)));
  const steps = [...new Set([...ORDER.filter((s) => rows.some((r) => r.step === s)), ...rows.map((r) => r.step)])];
  const n = (step, source) => rows.find((r) => r.step === step && r.source === source)?.n ?? 0;
  console.log(`chat_steps ${from} .. ${to ?? "dziś"}`);
  console.log(["krok".padEnd(16), ...sources.map((s) => s.padStart(10))].join(""));
  for (const step of steps) console.log([step.padEnd(16), ...sources.map((s) => String(n(step, s)).padStart(10))].join(""));
} finally {
  await client.query("rollback").catch(() => {});
  await client.end();
}
