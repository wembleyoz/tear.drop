import assert from "node:assert/strict";
import { test } from "node:test";
import { cards, getCard, tearForUi } from "../lib/deck";
import { readImport } from "../lib/tear-import";
import { MAX_SENTENCE_CHARS, MAX_TEARS_PER_REQUEST } from "../lib/tear-limits";

const now = new Date("2026-12-04T12:00:00Z");
const at = "2026-11-30T08:15:00.000Z";
const read = (tear: object) => readImport({ tears: [{ sentence: "Zdanie.", at, ...tear }] }, now)?.[0];

test("takes only the sentence, the moment and the card id", () => {
  const tear = read({ card_id: cards[0].id, gospel_text: "wymyślony", affirmation: "wymyślona", userId: "other" });
  assert.deepEqual(tear, { sentence: "Zdanie.", cardId: cards[0].id, createdAt: new Date(at), recognized: [] });
});

test("keeps the recognized Light of the tear's own card, and drops the rest", () => {
  const card = cards.find((c) => c.reading?.light?.length >= 2)!;
  const [first, second] = card.reading.light;
  const tear = read({ card_id: card.id, recognized: [second, "Cudza jakość", first] });
  assert.deepEqual(tear?.recognized, [first, second]);
  assert.deepEqual(read({ card_id: card.id, recognized: "nie lista" })?.recognized, []);
  assert.deepEqual(read({ recognized: [first] })?.recognized, []);
});

test("finds the card of an older tear by its texts, also where two cards share a title", () => {
  const shared = cards.filter((card) => cards.some((other) => other.id !== card.id && other.title === card.title));
  assert.ok(shared.length >= 2);
  for (const card of cards.filter((c) => c.gospel)) {
    const old = tearForUi("Zdanie.", getCard(card.id));
    delete old.card_id;
    assert.equal(read(old)?.cardId, card.id, card.id);
  }
});

test("keeps a tear without a card, or with one it cannot tell", () => {
  assert.equal(read({})?.cardId, null);
  assert.equal(read({ card_id: "no-such-card" })?.cardId, null);
  assert.equal(read({ card_title: "The Seed" })?.cardId, null);
});

test("does not trust a missing, broken or future date", () => {
  for (const value of [undefined, "kiedyś", "2999-01-01T00:00:00Z", "1970-01-01T00:00:00Z", 5]) {
    assert.deepEqual(read({ at: value })?.createdAt, now);
  }
});

test("refuses the whole request when any part cannot be taken", () => {
  const good = { sentence: "Zdanie.", at };
  for (const body of [
    null,
    {},
    { tears: [] },
    { tears: "x" },
    { tears: [good, null] },
    { tears: [good, { sentence: "   " }] },
    { tears: [good, { sentence: 7 }] },
    { tears: [{ sentence: "a".repeat(MAX_SENTENCE_CHARS + 1) }] },
    { tears: Array(MAX_TEARS_PER_REQUEST + 1).fill(good) },
  ]) {
    assert.equal(readImport(body, now), null);
  }
});
