import assert from "node:assert/strict";
import { test } from "node:test";
import { forget, readStored, store } from "../lib/browser-store";

/** A browser's storage that can be told to refuse. */
function browser() {
  const kept = new Map<string, string>();
  const area = {
    refuses: false,
    kept,
    getItem: (key: string) => kept.get(key) ?? null,
    setItem(key: string, value: string) {
      if (area.refuses) throw new Error("denied");
      kept.set(key, value);
    },
    removeItem: (key: string) => void kept.delete(key),
  };
  Object.assign(globalThis, { sessionStorage: area });
  return area;
}

test("what the browser keeps is not held in memory too", () => {
  const area = browser();
  store("session", "a", "1");
  assert.equal(readStored("session", "a"), "1");
  area.kept.delete("a"); // removed elsewhere, for example in another tab
  assert.equal(readStored("session", "a"), null);
});

test("what the browser refuses is held, and wins over an older value", () => {
  const area = browser();
  store("session", "b", "old");
  area.refuses = true;
  store("session", "b", "new");
  assert.equal(readStored("session", "b"), "new");
  forget("session", "b");
  assert.equal(readStored("session", "b"), null);
  area.refuses = false;
  store("session", "b", "kept");
  assert.equal(area.kept.get("b"), "kept");
});

test("a browser that may not even be asked", () => {
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    get() {
      throw new Error("denied");
    },
  });
  assert.equal(readStored("session", "c"), null);
  store("session", "c", "1");
  assert.equal(readStored("session", "c"), "1");
  forget("session", "c");
  assert.equal(readStored("session", "c"), null);
});
