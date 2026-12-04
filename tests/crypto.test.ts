import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { seal, unseal } from "../lib/crypto";

// A throwaway key for the tests. The real one is never needed here.
process.env.TEARDROP_DATA_KEY = randomBytes(32).toString("base64");

const sentence = "Zdanie próbne: zażółć gęślą jaźń.";

test("opens what it sealed, and the stored form holds no clear text", () => {
  const sealed = seal(sentence, "tear:user-a:1");
  assert.equal(unseal(sealed, "tear:user-a:1"), sentence);
  assert.ok(sealed.startsWith("v1."));
  assert.ok(!sealed.includes("Zdanie"));
  assert.ok(!Buffer.from(sealed.split(".")[3], "base64url").toString("utf8").includes("Zdanie"));
});

test("opens an empty value", () => {
  assert.equal(unseal(seal("", "context"), "context"), "");
});

test("uses a new IV every time", () => {
  const values = Array.from({ length: 50 }, () => seal(sentence, "context"));
  assert.equal(new Set(values.map((v) => v.split(".")[1])).size, 50);
  assert.equal(new Set(values).size, 50);
});

test("refuses a value moved to another context", () => {
  const sealed = seal(sentence, "tear:user-a:1");
  assert.throws(() => unseal(sealed, "tear:user-b:1"));
});

test("refuses a changed value", () => {
  const parts = seal(sentence, "context").split(".");
  for (const index of [1, 2, 3]) {
    const bytes = Buffer.from(parts[index], "base64url");
    bytes[0] ^= 1;
    const changed = parts.map((part, i) => (i === index ? bytes.toString("base64url") : part)).join(".");
    assert.throws(() => unseal(changed, "context"));
  }
});

test("refuses a shortened authentication tag", () => {
  const [format, iv, tag, body] = seal(sentence, "context").split(".");
  const short = Buffer.from(tag, "base64url").subarray(0, 4).toString("base64url");
  assert.throws(() => unseal([format, iv, short, body].join("."), "context"));
});

test("refuses clear text and unknown formats", () => {
  for (const value of [sentence, "", "v2.a.b.c", "v1.a.b", `${seal(sentence, "context")}.more`]) {
    assert.throws(() => unseal(value, "context"), /Unreadable sealed value/);
  }
});

test("does not open with another key, and refuses a key of the wrong length", () => {
  const sealed = seal(sentence, "context");
  const key = process.env.TEARDROP_DATA_KEY;
  try {
    process.env.TEARDROP_DATA_KEY = randomBytes(32).toString("base64");
    assert.throws(() => unseal(sealed, "context"));
    process.env.TEARDROP_DATA_KEY = randomBytes(16).toString("base64");
    assert.throws(() => seal(sentence, "context"), /32 bytes/);
  } finally {
    process.env.TEARDROP_DATA_KEY = key;
  }
});
