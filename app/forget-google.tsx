"use client";

// The site no longer uses Google Analytics. Browsers that once agreed to it may still hold its
// cookies (_ga, _ga_…, _gid) and the old choice in localStorage: both are removed on the first visit.

import { useEffect } from "react";

const OLD_CHOICE = "teardrop-analytics";

export default function ForgetGoogle() {
  useEffect(() => {
    try {
      if (localStorage.getItem(OLD_CHOICE) === null) return;
      localStorage.removeItem(OLD_CHOICE);
    } catch {
      return;
    }
    const host = location.hostname;
    const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
    for (const cookie of document.cookie.split(";")) {
      const name = cookie.split("=")[0].trim();
      if (!name.startsWith("_ga") && !name.startsWith("_gid")) continue;
      for (const domain of domains) {
        document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ""}`;
      }
    }
  }, []);
  return null;
}
