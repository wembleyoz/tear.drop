"use client";

// Vercel Web Analytics: counts page views without cookies. Before a view goes out, the address loses
// its query and fragment, and a saved conversation's id becomes [id], so no view points at one
// person's conversation.

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

function withoutDetails(event: BeforeSendEvent): BeforeSendEvent {
  const url = new URL(event.url);
  url.search = "";
  url.hash = "";
  url.pathname = url.pathname.replace(/^\/rozmowy\/[^/]+/, "/rozmowy/[id]");
  return { ...event, url: url.toString() };
}

export default function VisitCounter() {
  return <Analytics beforeSend={withoutDetails} />;
}
