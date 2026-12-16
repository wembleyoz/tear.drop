"use client";

// Vercel Web Analytics: counts page views without cookies. Before a view goes out, the address loses
// its query and fragment, and a saved conversation's id becomes [id], so no view points at one
// person's conversation.
//
// A browser the server has recognised as the author's own (see lib/steps.ts) sends no views at all.
//
// It also notes the campaign tag (utm_source, utm_campaign) of the address this tab came in by, so
// that a conversation begun later can be counted for it. The tag stays in this tab only.

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { useEffect } from "react";
import { rememberCampaign } from "@/lib/campaign";
import { uncountedHere } from "@/lib/steps";

function withoutDetails(event: BeforeSendEvent): BeforeSendEvent | null {
  if (uncountedHere()) return null;
  const url = new URL(event.url);
  url.search = "";
  url.hash = "";
  url.pathname = url.pathname.replace(/^\/rozmowy\/[^/]+/, "/rozmowy/[id]");
  return { ...event, url: url.toString() };
}

export default function VisitCounter() {
  useEffect(() => rememberCampaign(window.location.search), []);
  return <Analytics beforeSend={withoutDetails} />;
}
