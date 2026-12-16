import assert from "node:assert/strict";
import { test } from "node:test";
import { countsHere } from "../lib/counting";
import { countStep } from "../lib/db/chat-steps";
import { countConversation } from "../lib/db/conversation-days";

function withEnv(value: string | undefined, run: () => Promise<void> | void) {
  const before = process.env.VERCEL_ENV;
  if (value === undefined) delete process.env.VERCEL_ENV;
  else process.env.VERCEL_ENV = value;
  return Promise.resolve(run()).finally(() => {
    if (before === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = before;
  });
}

test("only production counts", async () => {
  await withEnv("production", () => assert.equal(countsHere(), true));
  await withEnv("preview", () => assert.equal(countsHere(), false));
  await withEnv(undefined, () => assert.equal(countsHere(), false));
});

test("a local copy counts nothing and never reaches the database", async () => {
  await withEnv(undefined, async () => {
    assert.equal(await countStep("chat-opened"), 0);
    await countConversation({ source: "", campaign: "" });
  });
});

test("without a list of the author's accounts, every visit counts and sign-in is never asked", async () => {
  const { uncountedVisitor } = await import("../lib/auth/uncounted");
  const before = process.env.TEARDROP_UNCOUNTED_USERS;
  delete process.env.TEARDROP_UNCOUNTED_USERS;
  try {
    assert.equal(await uncountedVisitor(), false);
  } finally {
    if (before !== undefined) process.env.TEARDROP_UNCOUNTED_USERS = before;
  }
});
