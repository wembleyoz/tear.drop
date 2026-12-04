"use client";

// The signed-in person's consent to saving, as the browser sees it. The server decides; this only
// asks and shows.

import { useEffect, useState } from "react";
import { CONSENT_VERSION, type ConsentStatus } from "@/lib/consent";

const FAILED = "Nie udało się połączyć. Spróbuj jeszcze raz za chwilę.";

export async function requestConsent(method: "GET" | "POST" | "DELETE" = "GET"): Promise<ConsentStatus> {
  const response = await fetch("/api/consent", {
    method,
    cache: "no-store",
    ...(method === "POST" && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accepted: true, version: CONSENT_VERSION }),
    }),
  }).catch(() => null);
  const body = await response?.json().catch(() => null);
  if (!response?.ok || !body) throw new Error((body as { error?: string } | null)?.error ?? FAILED);
  return body as ConsentStatus;
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : FAILED);

export function useConsent() {
  /** Null until the server has answered. */
  const [status, setStatus] = useState<ConsentStatus | null>(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Runs again whenever the page is shown after a visit elsewhere, so the answer stays current.
  useEffect(() => {
    let live = true;
    requestConsent().then(
      (next) => {
        if (!live) return;
        setStatus(next);
        setProblem("");
      },
      (error) => {
        if (!live) return;
        setStatus(null);
        setProblem(messageOf(error));
      },
    );
    return () => {
      live = false;
    };
  }, [attempt]);

  /** POST gives consent, DELETE withdraws it. Answers whether the change was made. */
  async function change(method: "POST" | "DELETE"): Promise<boolean> {
    setBusy(true);
    setProblem("");
    try {
      setStatus(await requestConsent(method));
      return true;
    } catch (error) {
      setProblem(messageOf(error));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { status, problem, busy, change, retry: () => setAttempt((n) => n + 1) };
}
