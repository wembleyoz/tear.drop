import assert from "node:assert/strict";
import { test } from "node:test";
import { countsHere } from "../lib/counting";
import { countStep } from "../lib/db/chat-steps";
import { countConversation } from "../lib/db/conversation-days";

function withEnv(env: { NODE_ENV?: string; TEARDROP_COUNTS?: string }, run: () => Promise<void> | void) {
  const keys = ["NODE_ENV", "TEARDROP_COUNTS"] as const;
  const vars = process.env as Record<string, string | undefined>;
  const before = keys.map((k) => vars[k]);
  for (const k of keys) {
    if (env[k] === undefined) delete vars[k];
    else vars[k] = env[k];
  }
  return Promise.resolve(run()).finally(() => {
    keys.forEach((k, i) => {
      if (before[i] === undefined) delete vars[k];
      else vars[k] = before[i];
    });
  });
}

test("a built site counts, unless the counts are turned off", async () => {
  await withEnv({ NODE_ENV: "production" }, () => assert.equal(countsHere(), true));
  await withEnv({ NODE_ENV: "production", TEARDROP_COUNTS: "off" }, () => assert.equal(countsHere(), false));
  await withEnv({ NODE_ENV: "development" }, () => assert.equal(countsHere(), false));
  await withEnv({}, () => assert.equal(countsHere(), false));
});

test("a local copy counts nothing and never reaches the database", async () => {
  await withEnv({ NODE_ENV: "development" }, async () => {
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
