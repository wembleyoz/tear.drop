// The campaign a person came in by, read from the utm_source and utm_campaign of the address. Only
// a short, plain tag is kept: anything else in the address is ignored, so a link cannot smuggle
// personal data into the counts. A Meta ad link without utm tags still carries fbclid: it counts as
// "facebook", and its value is never read.

import { readStored, store } from "./browser-store";

export type Campaign = { source: string; campaign: string };

export const CAMPAIGN_KEY = "teardrop:campaign";

/** A tag as it is counted: lower case, letters, digits, dot, dash and underscore, at most 60. */
export function cleanTag(value: unknown): string {
  if (typeof value !== "string") return "";
  const tag = value.trim().toLowerCase().slice(0, 60);
  return /^[a-z0-9._-]+$/.test(tag) ? tag : "";
}

/** The campaign in an address's query, or null when it names none. */
export function campaignIn(search: string): Campaign | null {
  const params = new URLSearchParams(search);
  const source = cleanTag(params.get("utm_source"));
  if (!source) return params.has("fbclid") ? { source: "facebook", campaign: "" } : null;
  return { source, campaign: cleanTag(params.get("utm_campaign")) };
}

/** Reads what the browser sent back, accepting only clean tags. */
export function readCampaign(value: unknown): Campaign {
  const v = (value ?? {}) as { source?: unknown; campaign?: unknown };
  const source = cleanTag(v.source);
  return { source, campaign: source ? cleanTag(v.campaign) : "" };
}

/** In the browser: keeps the campaign of the address this tab came in by, until the tab closes. */
export function rememberCampaign(search: string): void {
  const found = campaignIn(search);
  if (found) store("session", CAMPAIGN_KEY, JSON.stringify(found));
}

/** The same, as a script the browser runs while it reads the page: on a slow network a person can
 *  tap through to the conversation before rememberCampaign() has had a chance to run. It repeats
 *  cleanTag() and campaignIn() in plain JavaScript, and tests/campaign.test.ts holds them together. */
export const CAMPAIGN_SCRIPT = `try{(function(){
var q=new URLSearchParams(location.search);
function tag(v){v=(v||"").trim().toLowerCase().slice(0,60);return /^[a-z0-9._-]+$/.test(v)?v:""}
var s=tag(q.get("utm_source"));
var c=s?{source:s,campaign:tag(q.get("utm_campaign"))}:q.has("fbclid")?{source:"facebook",campaign:""}:null;
if(c)sessionStorage.setItem("${CAMPAIGN_KEY}",JSON.stringify(c))
})()}catch(e){}`;

/** In the browser: the campaign this tab came in by, or undefined. */
export function storedCampaign(): Campaign | undefined {
  try {
    const raw = readStored("session", CAMPAIGN_KEY);
    return raw ? readCampaign(JSON.parse(raw)) : undefined;
  } catch {
    return undefined;
  }
}
