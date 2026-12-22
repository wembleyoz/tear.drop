import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { CAMPAIGN_KEY, CAMPAIGN_SCRIPT, campaignIn, cleanTag, readCampaign } from "../lib/campaign";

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

test("a Meta ad link without utm tags counts as facebook, without the click id", () => {
  assert.deepEqual(campaignIn("?fbclid=IwAR0abc123"), { source: "facebook", campaign: "" });
  // utm tags, when the ad has them, say more and win.
  assert.deepEqual(campaignIn("?utm_source=instagram&utm_campaign=zima&fbclid=IwAR0abc123"), {
    source: "instagram",
    campaign: "zima",
  });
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

test("the script in the page keeps the same campaign as campaignIn()", () => {
  const addresses = [
    "",
    "?utm_campaign=x",
    "?utm_source=fb-prawda&utm_campaign=prawda&fbclid=IwAR0abc123",
    "?utm_source=%20FB-Tata%20&utm_campaign=Zima.2026_a",
    "?fbclid=IwAR0abc123",
    "?utm_source=jan.kowalski%40example.com&fbclid=IwAR0abc123",
    "?utm_source=jan.kowalski%40example.com",
    "?utm_source=google&utm_campaign=ala+ma+kota",
    `?utm_source=${"x".repeat(80)}`,
  ];
  for (const search of addresses) {
    const kept = new Map<string, string>();
    const sessionStorage = { setItem: (key: string, value: string) => kept.set(key, value) };
    runInNewContext(CAMPAIGN_SCRIPT, { location: { search }, sessionStorage, URLSearchParams });
    const found = campaignIn(search);
    assert.deepEqual([...kept], found ? [[CAMPAIGN_KEY, JSON.stringify(found)]] : [], search);
  }
});

test("a browser that keeps nothing does not stop the script", () => {
  const sessionStorage = {
    setItem() {
      throw new Error("denied");
    },
  };
  assert.doesNotThrow(() => runInNewContext(CAMPAIGN_SCRIPT, { location: { search: "?fbclid=a" }, sessionStorage, URLSearchParams }));
});
