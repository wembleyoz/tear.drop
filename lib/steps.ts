// In the browser: tells the server that a step on the way into a conversation happened, for a
// daily count only (see lib/db/chat-steps.ts), under the campaign source this tab came in by, if any.

import { campaignIn, storedCampaign } from "./campaign";
import type { BrowserStep } from "./db/chat-steps";

/** The campaign source of this tab. Read from the address too, because a step reported as the page
 *  first mounts can go out before the layout has stored the campaign. */
function source(): string | undefined {
  return storedCampaign()?.source || campaignIn(location.search)?.source || undefined;
}

/** Fire and forget: a lost count never holds anything up. */
export function reportStep(step: BrowserStep): void {
  void fetch("/api/step", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ step, source: source() }),
    keepalive: true,
  }).catch(() => {});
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
