import assert from "node:assert/strict";
import { test } from "node:test";
import { requestForHash, requestForTear, returnToCardHref } from "../app/card-links";
import { cardNames } from "../lib/deck";

test("a name two cards share carries its group, every other name stays as it is", () => {
  assert.equal(cardNames["archetypes-silence"], "The Silence (Archetypy)");
  assert.equal(cardNames["void-silence"], "The Silence (Pustka)");
  assert.equal(cardNames["roots-seed"], "The Seed (Korzenie)");
  assert.equal(cardNames["archetypes-seed"], "The Seed (Archetypy)");
  assert.equal(cardNames["flow-ebb"], "The Ebb");
  assert.equal(new Set(Object.values(cardNames)).size, Object.keys(cardNames).length);
});

test("returning to a card from the deck names the right one of two Silences", () => {
  const hash = returnToCardHref("void-silence").split("#")[1];
  assert.equal(requestForHash(hash, cardNames), "Chcę wrócić do karty The Silence (Pustka).");
});

test("returning to a tear quotes the person's own sentence and names its card", () => {
  const sentence = " Nie muszę jej zagłuszać, bo w niej Ktoś jest. ";
  assert.equal(
    requestForTear({ sentence, cardId: "archetypes-silence" }, cardNames),
    "Chcę wrócić do mojej łzy przy karcie The Silence (Archetypy): „Nie muszę jej zagłuszać, bo w niej Ktoś jest.”",
  );
  assert.equal(requestForTear({ sentence: "Zdanie." }, cardNames), "Chcę wrócić do mojej łzy: „Zdanie.”");
});
