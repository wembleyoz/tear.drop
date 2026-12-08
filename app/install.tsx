"use client";

// "Zainstaluj aplikację" in the side menu. Chrome and Edge offer their own install prompt, which we
// keep from the moment the browser fires it. Safari has none, so there we say where to tap.
// Hidden inside the installed app itself.

import { Download } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let deferred: InstallPrompt | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // keep it for the menu instead of a banner the person did not ask for
    deferred = e as InstallPrompt;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    deferred = null;
    notify();
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

type State = "hidden" | "prompt" | "ios" | "other";

// Safari on iOS, as the author checked it: Share sits in the address bar, and the item is lower in the
// sheet, so the person has to scroll to it.
const IOS_STEPS = "„Udostępnij” w pasku adresu, przewiń w dół i wybierz „Dodaj do ekranu głównego”.";

function current(): State {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (installed || standalone) return "hidden";
  if (deferred) return "prompt";
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  return ios ? "ios" : "other";
}

export default function Install() {
  const state = useSyncExternalStore(subscribe, current, () => "hidden" as State);
  const [help, setHelp] = useState(false);
  if (state === "hidden") return null;

  async function install() {
    if (state === "prompt" && deferred) {
      const prompt = deferred;
      deferred = null;
      await prompt.prompt();
      await prompt.userChoice.catch(() => null);
      notify();
    } else {
      setHelp((open) => !open);
    }
  }

  return (
    <div className="install">
      {/* Its own group at the very bottom; the line goes away with it once the app is installed. */}
      <div className="links-sep" aria-hidden="true" />
      <button type="button" className="install-button admin" onClick={install} aria-expanded={state === "prompt" ? undefined : help}>
        <Download aria-hidden="true" />
        Zainstaluj aplikację
      </button>
      {help && (
        <p className="install-help">
          {state === "ios"
            ? `W Safari stuknij ${IOS_STEPS} Teardrop otworzy się wtedy jak aplikacja.`
            : `Otwórz menu przeglądarki i wybierz „Zainstaluj aplikację” albo „Dodaj do ekranu głównego”. Na iPhonie: w Safari stuknij ${IOS_STEPS}`}
        </p>
      )}
    </div>
  );
}
