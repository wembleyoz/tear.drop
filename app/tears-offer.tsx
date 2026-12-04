"use client";

// Offers, to a signed-in person who agreed to saving, to move the tears kept in this browser to the
// account. Declining is remembered. Nothing leaves the browser before the person says so.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth/client";
import { MAX_TEARS_PER_REQUEST } from "@/lib/tear-limits";
import { declineOffer, markDataChanged, offerDeclined, readTears, removeTears } from "./chat-storage";
import { requestConsent } from "./use-consent";

const FAILED = "Nie udało się teraz przenieść łez. Zostają w tej przeglądarce.";

/** Sends the tears kept in this browser to the account, part by part. Only what the server has
 *  confirmed leaves the browser. Throws with what to tell the person. */
export async function moveTearsToAccount(): Promise<void> {
  try {
    const tears = readTears();
    for (let from = 0; from < tears.length; from += MAX_TEARS_PER_REQUEST) {
      const part = tears.slice(from, from + MAX_TEARS_PER_REQUEST);
      const response = await fetch("/api/tears/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tears: part }),
      });
      if (!response.ok) throw new Error((await response.json().catch(() => null))?.error ?? FAILED);
      removeTears(part);
    }
  } catch (error) {
    // A network failure carries an English message from the browser, so it is replaced.
    throw new Error(error instanceof Error && !(error instanceof TypeError) ? error.message : FAILED);
  }
}

export default function TearsOffer() {
  const { data: session } = authClient.useSession();
  return session ? <Offer key={session.user.id} userId={session.user.id} /> : null;
}

function Offer({ userId }: { userId: string }) {
  const [count, setCount] = useState(0);
  /** What happened to the offer, said in place of its buttons. */
  const [done, setDone] = useState("");
  const line = useRef<HTMLParagraphElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  // Checked again whenever the page is shown, as consent or the tears may have changed meanwhile.
  useEffect(() => {
    let live = true;
    void (async () => {
      const waiting = offerDeclined(userId) ? 0 : readTears().length;
      const consent = waiting ? await requestConsent().catch(() => null) : null;
      if (live) setCount(consent?.given ? waiting : 0);
    })();
    return () => {
      live = false;
    };
  }, [userId]);

  useLayoutEffect(
    () => () => {
      setDone("");
      setProblem("");
    },
    [],
  );

  // The buttons are gone by then, so the focus moves to the line that says what happened.
  useEffect(() => {
    if (done) line.current?.focus();
  }, [done]);

  async function move() {
    setBusy(true);
    setProblem("");
    try {
      await moveTearsToAccount();
      markDataChanged();
      setCount(0);
      setDone("Łzy są już na koncie.");
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function keepHere() {
    declineOffer(userId);
    setCount(0);
    setDone("Łzy zostają w tej przeglądarce.");
  }

  return (
    <div className={`offer${count || done ? " shown" : ""}`}>
      {count > 0 && (
        <section aria-labelledby="tears-offer">
          <p id="tears-offer">Łzy zapisane w tej przeglądarce: {count}. Przenieść na konto? Stąd wtedy znikną.</p>
          <button type="button" className="primary" onClick={move} disabled={busy}>Przenieś na konto</button>
          <button type="button" className="quiet" onClick={keepHere} disabled={busy}>Zostaw tutaj</button>
        </section>
      )}
      <p ref={line} tabIndex={-1} className="status" role="status">{done}</p>
      {problem && <p className="problem" role="alert">{problem}</p>}
    </div>
  );
}
