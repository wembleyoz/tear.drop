"use client";

// One piece of the signed-in person's data, as a page shows it. Asked again whenever the page is
// shown after a visit elsewhere, so that it does not show what has been deleted since.

import { useEffect, useState } from "react";

const FAILED = "Nie udało się połączyć. Spróbuj jeszcze raz za chwilę.";

/** `version` is anything that changes when the record may have changed. Without a url nothing is asked. */
export function useAccountRecord<T>(url: string | null, version = "") {
  const [data, setData] = useState<T | null>(null);
  /** The server has no such record for this account. */
  const [missing, setMissing] = useState(false);
  const [problem, setProblem] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!url) return;
    let live = true;
    void (async () => {
      const response = await fetch(url, { cache: "no-store" }).catch(() => null);
      const body = await response?.json().catch(() => null);
      if (!live) return;
      if (response?.status === 404) {
        setMissing(true);
        setData(null);
        setProblem("");
      } else if (response?.ok && body) {
        setMissing(false);
        setData(body as T);
        setProblem("");
      } else {
        setData(null);
        setProblem((body as { error?: string } | null)?.error ?? FAILED);
      }
    })();
    return () => {
      live = false;
    };
  }, [url, attempt, version]);

  return { data, missing, problem, change: setData, retry: () => setAttempt((n) => n + 1) };
}

/** Sends a deletion. Answers an empty string when done, otherwise what to tell the person. A record
 *  that is already gone counts as done. */
export async function requestDeletion(url: string): Promise<string> {
  const response = await fetch(url, { method: "DELETE" }).catch(() => null);
  if (response?.ok || response?.status === 404) return "";
  const body = await response?.json().catch(() => null);
  return (body as { error?: string } | null)?.error ?? FAILED;
}
