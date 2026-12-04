"use client";

// Registers the service worker (public/sw.js) in production, so the installed app has an offline page.

import { useEffect } from "react";
import "./install"; // starts listening for the browser's install prompt as early as possible

export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}
