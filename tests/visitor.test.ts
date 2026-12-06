import assert from "node:assert/strict";
import { test } from "node:test";
import { ipOf, visitorFull, visitorKey } from "../lib/visitor";

const req = (headers: Record<string, string>) => new Request("https://www.teardrop.in/api/session", { headers });

test("the address comes from Vercel's headers, x-real-ip first", () => {
  assert.equal(ipOf(req({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" })), "203.0.113.7");
  assert.equal(ipOf(req({ "x-forwarded-for": "198.51.100.1, 10.0.0.1" })), "198.51.100.1");
  assert.equal(ipOf(req({})), null);
});

test("the key hides the address, is stable for one secret and differs between secrets", () => {
  const a = visitorKey("203.0.113.7", "secret-one");
  assert.equal(a, visitorKey("203.0.113.7", "secret-one"));
  assert.notEqual(a, visitorKey("203.0.113.8", "secret-one"));
  assert.notEqual(a, visitorKey("203.0.113.7", "secret-two"));
  assert.ok(!a.includes("203"));
  assert.equal(a.length, 32);
});

test("a visitor is full at either cap", () => {
  const caps = { hour: 5, day: 12 };
  assert.equal(visitorFull({ hour: 4, day: 11 }, caps), false);
  assert.equal(visitorFull({ hour: 5, day: 5 }, caps), true);
  assert.equal(visitorFull({ hour: 0, day: 12 }, caps), true);
});
