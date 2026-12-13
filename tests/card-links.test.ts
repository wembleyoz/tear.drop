import assert from "node:assert/strict";
import { test } from "node:test";
import { ALMOST_MISSED_HASH, invitationForHash, requestForHash } from "../app/card-links";

test("the question about the day greets the person and leaves the box empty", () => {
  assert.equal(invitationForHash(ALMOST_MISSED_HASH)?.question, "Co dziś prawie Ci umknęło?");
  assert.equal(requestForHash(ALMOST_MISSED_HASH, {}), undefined);
});

test("other addresses bring no invitation", () => {
  assert.equal(invitationForHash(""), undefined);
  assert.equal(invitationForHash("czym-jest-teardrop"), undefined);
  assert.equal(requestForHash("czym-jest-teardrop", {}), "Czym jest Teardrop?");
});
