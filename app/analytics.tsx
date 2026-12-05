"use client";

// Visit statistics through Google Tag Manager, only with the person's consent. Until they agree,
// nothing is loaded and the browser makes no request to Google. The choice lives in this browser;
// declining is as easy as agreeing, and it can be changed on the privacy page at any time.
// The site itself never puts the content of conversations or tears into the data layer.

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";

const GTM_ID = "GTM-KVSFQRBX";
const KEY = "teardrop-analytics";
const CHANGED = "teardrop-analytics-changed";

type Choice = "granted" | "denied";

function readChoice(): Choice | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The choice made in this browser: null when none yet, undefined while rendering on the server. */
const useChoice = () => useSyncExternalStore<Choice | null | undefined>(subscribe, readChoice, () => undefined);

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

let loaded = false;

/** Starts Tag Manager with Consent Mode: statistics allowed, everything about ads refused. */
function loadTagManager() {
  if (loaded) return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // Consent Mode reads the arguments object itself, not an array.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  const denied = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
  window.gtag("consent", "default", { ...denied, analytics_storage: "denied" });
  window.gtag("consent", "update", { ...denied, analytics_storage: "granted" });
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.appendChild(script);
}

/** Removes the Google Analytics cookies this site set (_ga, _ga_…), on this host and its parent domain. */
function forgetAnalyticsCookies() {
  const host = location.hostname;
  const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0].trim();
    if (!name.startsWith("_ga") && !name.startsWith("_gid")) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ""}`;
    }
  }
}

export function chooseAnalytics(choice: Choice) {
  const wasGranted = readChoice() === "granted";
  localStorage.setItem(KEY, choice);
  window.dispatchEvent(new Event(CHANGED));
  if (choice === "denied" && wasGranted) {
    window.gtag?.("consent", "update", { analytics_storage: "denied" });
    forgetAnalyticsCookies();
    // A loaded Tag Manager cannot be unloaded; a fresh page starts without it.
    if (loaded) location.reload();
  }
}

/** In the layout: loads Tag Manager after consent, and until a choice is made asks for it. */
export default function Analytics() {
  const choice = useChoice();
  useEffect(() => {
    if (choice === "granted") loadTagManager();
  }, [choice]);
  if (choice !== null) return null;
  return (
    <section className="consent-bar" aria-label="Statystyki odwiedzin">
      <p>
        Czy możemy liczyć odwiedziny? Statystyki Google pokazują nam, które strony są odwiedzane. Nie trafia do nich
        treść rozmów ani łez. <Link href="/prywatnosc#statystyki">Więcej</Link>
      </p>
      <div className="consent-bar-actions">
        <button type="button" className="quiet" onClick={() => chooseAnalytics("denied")}>
          Nie, dziękuję
        </button>
        <button type="button" className="quiet" onClick={() => chooseAnalytics("granted")}>
          Tak, zgadzam się
        </button>
      </div>
    </section>
  );
}

/** On the privacy page: the current choice, and the way to change it. */
export function AnalyticsChoice() {
  const choice = useChoice();
  if (choice === undefined) return null;
  return (
    <p className="analytics-choice">
      {choice === "granted" ? "W tej przeglądarce statystyki są włączone. " : "W tej przeglądarce statystyki są wyłączone. "}
      {choice === "granted" ? (
        <button type="button" className="quiet" onClick={() => chooseAnalytics("denied")}>Wyłącz statystyki</button>
      ) : (
        <button type="button" className="quiet" onClick={() => chooseAnalytics("granted")}>Włącz statystyki</button>
      )}
    </p>
  );
}
