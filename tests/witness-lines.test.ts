import assert from "node:assert/strict";
import { test } from "node:test";
import { asLines } from "../lib/witness-lines";

test("short thoughts become lines without empty lines between them", () => {
  assert.equal(asLines("Od dzieciństwa.\n\nCo w tym jest dziś najcięższe?"), "Od dzieciństwa.\nCo w tym jest dziś najcięższe?");
  assert.equal(asLines("Jeden.\n \n\nDwa.\n\nTrzy?\n"), "Jeden.\nDwa.\nTrzy?");
});

test("a single line and lines already together stay as they are", () => {
  assert.equal(asLines("Grasz sam w nocy."), "Grasz sam w nocy.");
  assert.equal(asLines("Tak?\nJak teraz?"), "Tak?\nJak teraz?");
});

test("a longer answer keeps its paragraphs", () => {
  const long = "Teardrop to kontemplacyjna talia 74 kart. ".repeat(4).trim();
  assert.equal(asLines(`${long}\n\nCzy chcesz kartę?`), `${long}\n\nCzy chcesz kartę?`);
});
