"use client";

// Going back into a saved conversation: it takes the place of the one in this tab. A conversation
// that is saved to the account stays in the history, so only an unsaved one is asked about.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth/client";
import { continueSaved, wouldLoseCurrent } from "../../chat-storage";

const FAILED = "Nie udało się połączyć. Spróbuj jeszcze raz za chwilę.";

export default function Continue({ id }: { id: string }) {
  const owner = authClient.useSession().data?.user.id;
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  /** The server said this conversation cannot go on, so the button goes. */
  const [closed, setClosed] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const keeper = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  const answer = useRef<HTMLParagraphElement>(null);
  const shown = useRef(true);

  // Nothing left open or half done should be waiting on return from another page.
  useLayoutEffect(() => {
    shown.current = true;
    return () => {
      shown.current = false;
      setAsking(false);
      setBusy(false);
      setProblem("");
    };
  }, []);

  useEffect(() => {
    if (asking) keeper.current?.focus();
    else if (returnFocus.current) opener.current?.focus();
    returnFocus.current = false;
  }, [asking]);

  // The button that had the focus is gone, so the focus moves to the reason.
  useEffect(() => {
    if (closed) answer.current?.focus();
  }, [closed]);

  async function go(user: string) {
    setBusy(true);
    setProblem("");
    const response = await fetch(`/api/conversations/${encodeURIComponent(id)}/resume`, { method: "POST" }).catch(() => null);
    const body: { token?: string; error?: string } | null = (await response?.json().catch(() => null)) ?? null;
    // Someone who has moved on in the meantime is not pulled back.
    if (!shown.current) return;
    if (!response?.ok || !body?.token) {
      setBusy(false);
      setAsking(false);
      setClosed(response?.status === 410);
      setProblem(body?.error ?? FAILED);
      return;
    }
    continueSaved(body.token, user);
    // A full load on purpose, so that nothing of the earlier conversation stays behind in the chat.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  }

  function stay() {
    if (busy) return;
    returnFocus.current = true;
    setAsking(false);
  }

  if (!owner) return null;
  return (
    <div className="continue">
      {closed ? null : asking ? (
        <div className="confirm" role="group" aria-labelledby="continue-question" onKeyDown={(e) => e.key === "Escape" && stay()}>
          <p id="continue-question">Bieżąca rozmowa nie jest zapisana na koncie. Zastąpić ją tą?</p>
          <div className="choices">
            <button ref={keeper} type="button" className="primary" onClick={stay} disabled={busy}>Zostaw bieżącą</button>
            <button type="button" className="quiet" onClick={() => go(owner)} disabled={busy}>Zastąp</button>
          </div>
        </div>
      ) : (
        <button
          ref={opener}
          type="button"
          className="primary"
          disabled={busy}
          onClick={() => (wouldLoseCurrent(owner) ? setAsking(true) : void go(owner))}
        >
          Wróć do tej rozmowy
        </button>
      )}
      <p ref={answer} className="problem" role="alert" tabIndex={-1}>{problem}</p>
    </div>
  );
}
