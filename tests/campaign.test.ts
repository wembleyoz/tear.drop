import assert from "node:assert/strict";
import { test } from "node:test";
import { campaignIn, cleanTag, readCampaign } from "../lib/campaign";

test("reads the campaign of an ad link", () => {
  assert.deepEqual(campaignIn("?utm_source=facebook&utm_medium=paid&utm_campaign=Grudzien-2026"), {
    source: "facebook",
    campaign: "grudzien-2026",
  });
});

test("an address without utm_source names no campaign", () => {
  assert.equal(campaignIn("?utm_campaign=x"), null);
  assert.equal(campaignIn(""), null);
});

test("anything but a short plain tag is left out", () => {
  assert.equal(cleanTag("jan.kowalski@example.com"), "");
  assert.equal(cleanTag("ala ma kota"), "");
  assert.equal(cleanTag("x".repeat(80)), "x".repeat(60));
  assert.equal(cleanTag(42), "");
});

test("what the browser sends back is checked again", () => {
  assert.deepEqual(readCampaign({ source: "Google", campaign: "<b>" }), { source: "google", campaign: "" });
  assert.deepEqual(readCampaign({ campaign: "solo" }), { source: "", campaign: "" });
  assert.deepEqual(readCampaign(undefined), { source: "", campaign: "" });
});
