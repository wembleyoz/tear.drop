import assert from "node:assert/strict";
import { test } from "node:test";
import { cards } from "../lib/deck";
import { lightOf, readRecognized } from "../lib/light";

const card = cards.find((c) => c.reading?.light?.length === 3)!;
const [a, b, c] = card.reading.light;

test("every card has its Light", () => {
  for (const each of cards) assert.ok(lightOf(each.id).length > 0, each.id);
  assert.deepEqual(lightOf(null), []);
  assert.deepEqual(lightOf("no-such-card"), []);
});

test("takes the card's own qualities once, in the card's order", () => {
  assert.deepEqual(readRecognized([c, a, c], card.id), { recognized: [a, c], foreign: false });
  assert.deepEqual(readRecognized([], card.id), { recognized: [], foreign: false });
});

test("says when something outside the card's Light was named", () => {
  assert.deepEqual(readRecognized([b, "Cudza jakość"], card.id), { recognized: [b], foreign: true });
  assert.deepEqual(readRecognized([a], null), { recognized: [], foreign: true });
});

test("refuses what is not a list of texts", () => {
  for (const value of [undefined, null, "Spontaniczność", [1], [a, null], { 0: a }, Array(21).fill(a)]) {
    assert.equal(readRecognized(value, card.id), null);
  }
});
