import assert from "node:assert/strict";
import { test } from "node:test";
import { APIError } from "@anthropic-ai/sdk";
import { alertMessage, describeFailure, shouldAlert } from "../lib/alert";

test("only the first failed start of the day sends an alert", () => {
  assert.equal(shouldAlert(1, 0, null), true);
  assert.equal(shouldAlert(2, 0, null), false);
  assert.equal(shouldAlert(40, 0, 0), false);
});

test("without the database, one instance alerts at most once an hour", () => {
  assert.equal(shouldAlert(null, 1000, null), true);
  assert.equal(shouldAlert(null, 1000 + 30 * 60_000, 1000), false);
  assert.equal(shouldAlert(null, 1000 + 60 * 60_000, 1000), true);
});

test("an API error keeps its own message, which names a setting", () => {
  const error = APIError.generate(
    400,
    { type: "error", error: { type: "invalid_request_error", message: "Missing required tool: skills require the `read` tool." } },
    undefined,
    new Headers(),
  );
  assert.equal(describeFailure(error), "Anthropic API 400: Missing required tool: skills require the `read` tool.");
});

test("any other error keeps only its kind and code, never its message", () => {
  const error = Object.assign(new Error('insert into session_starts values ($1) params: 1.2.3.4'), { code: "ECONNRESET" });
  const text = describeFailure(error);
  assert.equal(text, "Error (ECONNRESET)");
  assert.doesNotMatch(text, /1\.2\.3\.4/);
});

test("the alert is in Polish time and names the agent", () => {
  const { subject, text } = alertMessage("Anthropic API 400", "agent_x", new Date("2026-12-13T13:12:00Z"));
  assert.match(subject, /nie może się zacząć/);
  assert.match(text, /13\.12\.2026, 14:12/);
  assert.match(text, /agent_x/);
  assert.doesNotMatch(subject + text, /—/);
});
