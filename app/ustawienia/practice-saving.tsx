"use client";

// The consent to keeping the traces of exercises on the account: its state, and the way to withdraw
// it. It is given on /cwiczenia, and stands apart from the consent to saving conversations and tears.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ConsentStatus } from "@/lib/consent";
import { api } from "@/lib/trpc/client";
import ConfirmDelete from "../confirm-delete";
import { sayDay } from "../dates";

const FAILED = "Nie udało się połączyć. Spróbuj jeszcze raz za chwilę.";

export default function PracticeSaving() {
  const [status, setStatus] = useState<ConsentStatus | null>(null);
  const [problem, setProblem] = useState("");
  const [attempt, setAttempt] = useState(0);
  const state = useRef<HTMLParagraphElement>(null);

  // Runs again whenever the page is shown after a visit elsewhere.
  useEffect(() => {
    let live = true;
    api.practice.consent.query().then(
      (next) => {
        if (!live) return;
        setStatus(next);
        setProblem("");
      },
      () => live && setProblem(FAILED),
    );
    return () => {
      live = false;
    };
  }, [attempt]);

  async function withdraw() {
    setProblem("");
    try {
      await api.practice.withdrawConsent.mutate();
    } catch {
      setProblem(FAILED);
      return false;
    }
    setStatus({ given: false, givenAt: null });
    // The button is gone now, so the focus moves to the line that says what happened.
    state.current?.focus();
    return true;
  }

  return (
    <section className="form" aria-labelledby="practice-title">
      <h3 id="practice-title">Zapis śladów treningu</h3>
      <p ref={state} tabIndex={-1} id="practice-state" className="lead" role="status">
        {!status
          ? problem ? "" : "Chwila…"
          : status.given ? `Włączony od ${sayDay(status.givenAt!)}.` : "Wyłączony. Na koncie nie ma śladów treningu."}
      </p>
      {status && !status.given && <Link href="/cwiczenia">Trening</Link>}
      {status?.given && (
        <ConfirmDelete
          label="Wycofaj zgodę"
          about="practice-title"
          question="Wycofanie zgody usunie z konta wszystkie ślady treningu. Tego nie da się cofnąć."
          keep="Zostaw jak jest"
          confirm="Wycofaj i usuń"
          onConfirm={withdraw}
        />
      )}
      {problem && <p className="problem" role="alert">{problem}</p>}
      {problem && !status && (
        <button type="button" className="quiet" onClick={() => setAttempt((n) => n + 1)}>Spróbuj jeszcze raz</button>
      )}
    </section>
  );
}
