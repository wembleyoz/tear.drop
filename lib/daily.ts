// The card of the day: one card for everyone, the same for the whole day in Poland.
//
// The app chooses it, never the model. The drawable cards are dealt in cycles: each cycle is the
// whole deck in a shuffled order, so every card comes once per cycle (52 days) and none returns too
// soon. The order comes from TEARDROP_DAILY_SEED, so it is stable on every server and across
// deployments without a database, and future cards cannot be read from the code.
//
// Changing the seed or the set of drawable cards reshuffles every day, past ones included.

import { createHmac } from "node:crypto";
import { config } from "./config";
import { cardForUi, drawableCards, getCard, renderCard, type Card, type UiCard } from "./deck";

/** The first day with a card of the day. The calendar starts here. */
export const FIRST_DAY = "2026-12-01";

const DAY_MS = 86_400_000;
const warsaw = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Warsaw",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The date in Poland at that moment, as YYYY-MM-DD. The card changes at midnight Polish time. */
export const warsawDate = (at = new Date()) => warsaw.format(at);

const isDate = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(`${date}T00:00:00Z`));
const dayNumber = (date: string) => Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${FIRST_DAY}T00:00:00Z`)) / DAY_MS);
const dateOfDay = (n: number) => new Date(Date.parse(`${FIRST_DAY}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

/** The deck's order in one cycle: a Fisher-Yates shuffle driven by HMAC(seed, cycle). */
function shuffled(seed: string, cycle: number, ids: string[]): string[] {
  const order = [...ids].sort();
  let pool = Buffer.alloc(0);
  let block = 0;
  const next = () => {
    if (pool.length < 4) {
      pool = Buffer.concat([pool, createHmac("sha256", seed).update(`teardrop-day:${cycle}:${block++}`).digest()]);
    }
    const value = pool.readUInt32BE(0);
    pool = pool.subarray(4);
    return value;
  };
  for (let i = order.length - 1; i > 0; i--) {
    const j = next() % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** The order of one cycle, adjusted so that a cycle never begins with the card that ended the last. */
export function cycleOrder(seed: string, cycle: number, ids: string[]): string[] {
  const order = shuffled(seed, cycle, ids);
  if (cycle > 0 && order.length > 2 && order[0] === shuffled(seed, cycle - 1, ids).at(-1)) {
    [order[0], order[1]] = [order[1], order[0]];
  }
  return order;
}

/** Which card id belongs to a day, for a given seed and deck. Days before FIRST_DAY have none. */
export function cardIdForDate(seed: string, ids: string[], date: string): string | undefined {
  if (!isDate(date) || ids.length === 0) return undefined;
  const n = dayNumber(date);
  if (n < 0) return undefined;
  return cycleOrder(seed, Math.floor(n / ids.length), ids)[n % ids.length];
}

const drawableIds = () => drawableCards.map((c) => c.id);

/** The card of a day, up to today. Future days stay hidden. */
export function cardOfDay(date: string, today = warsawDate()): Card | undefined {
  if (!isDate(date) || date > today) return undefined;
  const id = cardIdForDate(config.dailySeed(), drawableIds(), date);
  return id ? getCard(id) : undefined;
}

export const cardOfToday = () => {
  const date = warsawDate();
  return { date, card: cardOfDay(date, date)! };
};

/** What the Witness reads when it opens the card of the day (todays_card). */
export const todaysCardText = (date: string, card: Card) =>
  `KARTA DNIA ${date}: ta sama dla wszystkich do północy czasu polskiego. Nie wybrała jej rozmowa ani ty, ` +
  "tylko leży dziś na stole dla każdego. Aplikacja pokazała ją człowiekowi. Odtąd to karta tej rozmowy.\n\n" +
  renderCard(card);

export type UiDay = { date: string; card: UiCard };

/** Every day from FIRST_DAY to today, oldest first, with its card. */
export function daysSoFar(today = warsawDate()): UiDay[] {
  const days: UiDay[] = [];
  for (let n = 0; n <= dayNumber(today); n++) {
    const date = dateOfDay(n);
    const card = cardOfDay(date, today);
    if (card) days.push({ date, card: cardForUi(card) });
  }
  return days;
}
