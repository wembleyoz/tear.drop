import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { illustrationSrc } from "../lib/card-plate";
import { cards } from "../lib/deck";

test("every card, the letters included, has its illustration", () => {
  const missing = cards.filter((c) => !existsSync(join(process.cwd(), "public", illustrationSrc(c.id))));
  assert.deepEqual(missing.map((c) => c.id), []);
});
