// Tears brought from a browser to an account, once, at the person's request. Only the sentence, the
// moment, the card id and the recognized qualities of that card's Light are taken. The Gospel passage and affirmation are never taken from the
// browser: they are read from the deck by card id when the tear is shown.

import { cards, getCard } from "./deck";
import { readRecognized } from "./light";
import { MAX_SENTENCE_CHARS, MAX_TEARS_PER_REQUEST } from "./tear-limits";

export type ImportedTear = { sentence: string; cardId: string | null; createdAt: Date; recognized: string[] };

const asText = (value: unknown) => (typeof value === "string" ? value : "");

/** Tears kept in a browser before card ids were stored name their card by title. Two titles belong to
 *  two cards each, so the affirmation and the passage settle which one it was. */
function findCardId(tear: Record<string, unknown>): string | null {
  const byId = getCard(asText(tear.card_id));
  if (byId) return byId.id;
  let found = cards.filter((c) => c.title === asText(tear.card_title));
  if (found.length > 1) found = found.filter((c) => c.affirmation === asText(tear.affirmation));
  if (found.length > 1) found = found.filter((c) => c.gospel?.text === asText(tear.gospel_text));
  return found.length === 1 ? found[0].id : null;
}

/** Reads the request body `{ tears: [...] }`. Answers null if any of it cannot be taken whole, so
 *  that the browser never deletes a tear that was left behind. */
export function readImport(body: unknown, now = new Date()): ImportedTear[] | null {
  const list = (body as { tears?: unknown } | null)?.tears;
  if (!Array.isArray(list) || !list.length || list.length > MAX_TEARS_PER_REQUEST) return null;
  const result: ImportedTear[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") return null;
    const tear = item as Record<string, unknown>;
    const sentence = asText(tear.sentence);
    if (!sentence.trim() || sentence.length > MAX_SENTENCE_CHARS) return null;
    const at = new Date(asText(tear.at));
    const createdAt = Number.isFinite(at.getTime()) && at <= now && at.getFullYear() >= 2020 ? at : now;
    const cardId = findCardId(tear);
    // Marks that are not this card's Light are left out, without holding up the tear itself.
    const recognized = readRecognized(tear.recognized ?? [], cardId)?.recognized ?? [];
    result.push({ sentence, cardId, createdAt, recognized });
  }
  return result;
}
