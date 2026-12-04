"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import TearsOffer from "../tears-offer";
import { useConsent } from "../use-consent";

export default function ConsentForm() {
  const { data: session, isPending } = authClient.useSession();
  if (isPending) return <p className="lead">Chwila…</p>;
  if (!session) {
    return (
      <div className="form">
        <p className="lead">Zapis dotyczy tylko zalogowanego konta.</p>
        <Link href="/logowanie">Zaloguj</Link>
        <Link href="/rozmowa">Wróć do rozmowy</Link>
      </div>
    );
  }
  // A fresh form for every account, so nothing ticked or loaded carries over.
  return <ConsentChoice key={session.user.id} />;
}

function ConsentChoice() {
  const { status, problem, busy, change, retry } = useConsent();
  const [agreed, setAgreed] = useState(false);
  const [justGiven, setJustGiven] = useState(false);
  const line = useRef<HTMLParagraphElement>(null);

  // Leaving the page forgets the tick: the box is unchecked every time the screen appears.
  useLayoutEffect(
    () => () => {
      setAgreed(false);
      setJustGiven(false);
    },
    [],
  );

  // The form is gone by then, so the focus moves to the line that says what happened.
  useEffect(() => {
    if (justGiven) line.current?.focus();
  }, [justGiven]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!agreed || busy) return;
    if (await change("POST")) setJustGiven(true);
  }

  return (
    <>
      <p ref={line} tabIndex={-1} className="status" role="status">
        {justGiven ? "Zapis jest włączony." : status?.given ? "Zapis jest już włączony dla tego konta." : ""}
      </p>

      {!status && !problem && <p className="lead">Chwila…</p>}

      {status?.given && <TearsOffer />}

      {status?.given && (
        <div className="form">
          <Link href="/rozmowa">Wróć do rozmowy</Link>
          <Link href="/ustawienia">Ustawienia</Link>
        </div>
      )}

      {status && !status.given && (
        <form className="form consent" onSubmit={submit}>
          <label className="check">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>
              Zgadzam się na zapisywanie moich rozmów i łez na koncie, także tego, co dotyczy wiary i zdrowia
              psychicznego.
            </span>
          </label>
          <button type="submit" className="primary" disabled={!agreed || busy}>Włącz zapis</button>
          <Link href="/rozmowa">Nie teraz</Link>
        </form>
      )}

      {problem && <p className="problem" role="alert">{problem}</p>}
      {problem && !status && (
        <div className="form">
          <button type="button" className="quiet" onClick={retry}>Spróbuj jeszcze raz</button>
          <Link href="/rozmowa">Wróć do rozmowy</Link>
        </div>
      )}
    </>
  );
}
