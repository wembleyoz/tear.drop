// In the browser: tells the server that a step on the way into a conversation happened, for a
// daily count only (see lib/db/chat-steps.ts), under the campaign source this tab came in by, if any.

import { campaignIn, storedCampaign } from "./campaign";
import type { BrowserStep } from "./db/chat-steps";

/** The campaign source of this tab. Read from the address too, because a step reported as the page
 *  first mounts can go out before the layout has stored the campaign. */
function source(): string | undefined {
  return storedCampaign()?.source || campaignIn(location.search)?.source || undefined;
}

const UNCOUNTED_KEY = "teardrop:uncounted";

/** Whether this browser belongs to the author's own account, as the server once said: it then reports
 *  no steps and no page views, even after signing out. */
export function uncountedHere(): boolean {
  try {
    return localStorage.getItem(UNCOUNTED_KEY) === "1";
  } catch {
    return false;
  }
}

/** Fire and forget: a lost count never holds anything up. */
export function reportStep(step: BrowserStep): void {
  if (uncountedHere()) return;
  void fetch("/api/step", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ step, source: source() }),
    keepalive: true,
  })
    .then((response) => {
      if (response.headers.get("X-Teardrop-Uncounted") === "1") localStorage.setItem(UNCOUNTED_KEY, "1");
    })
    .catch(() => {});
}

/** Counts a step at most once a tab, so reloads, returns and second clicks do not count it again:
 *  the opening steps are then counted in the same unit, one tab, and can be compared. */
export function reportOnce(step: BrowserStep): void {
  const key = `teardrop:step:${step}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    return;
  }
  reportStep(step);
}
