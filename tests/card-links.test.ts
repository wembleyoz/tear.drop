import assert from "node:assert/strict";
import { test } from "node:test";
import { ALMOST_MISSED_HASH, ALMOST_MISSED_HREF, requestForHash } from "../app/card-links";

test("the front page's button puts the sentence about the day in the box", () => {
  assert.equal(requestForHash(ALMOST_MISSED_HASH, {}), "Coś mi prawie dziś umknęło.");
  assert.equal(ALMOST_MISSED_HREF, "/rozmowa?z=prawie-umknelo#prawie-umknelo");
});

test("the plain conversation opens with an empty box", () => {
  assert.equal(requestForHash("", {}), undefined);
  assert.equal(requestForHash("czym-jest-teardrop", {}), "Czym jest Teardrop?");
});
