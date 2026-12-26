"use client";

// The ways to have the traces on the account: the consent to it, and moving there what this browser
// already holds. Nothing goes there before the person says so.
// Changing what a person agrees to here means raising PRACTICE_CONSENT_VERSION in lib/consent.ts.

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { agreeToAccount, moveToAccount, movable, usePractice } from "./practice";

export default function Keeping({ any }: { any: boolean }) {
  const { account, local } = usePractice();
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState("");
  const [problem, setProblem] = useState("");
  const line = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(
    () => () => {
      setSaid("");
      setProblem("");
    },
    [],
  );

  // The button is gone by then, so the focus moves to the line that says what happened.
  useEffect(() => {
    if (said) line.current?.focus();
  }, [said]);

  async function run(change: () => Promise<string>, done: string) {
    setBusy(true);
    setSaid("");
    const wrong = await change();
    setBusy(false);
    setProblem(wrong);
    if (!wrong) setSaid(done);
  }

  const intro = account?.consent
    ? "Nowe ślady zapisują się na Twoim koncie."
    : any ? "" : "Po ćwiczeniu możesz zostawić tu ślad.";

  return (
    <div className="ex-keeping">
      {intro && <p className="ex-intro">{intro}</p>}
      {account && !account.consent && (
        <Consent busy={busy} onAgree={() => run(agreeToAccount, "Zapis na koncie jest włączony.")} />
      )}
      {account?.consent && movable(local).length > 0 && (
        <div className="ex-actions">
          <p>Część śladów jest zapisana w tej przeglądarce. Przenieść je na konto? Stąd wtedy znikną.</p>
          <button type="button" className="quiet" disabled={busy} onClick={() => run(moveToAccount, "Ślady są już na koncie.")}>
            Przenieś na konto
          </button>
        </div>
      )}
      <p ref={line} tabIndex={-1} className="status" role="status">{account?.consent ? said : ""}</p>
      {problem && <p className="problem" role="alert">{problem}</p>}
    </div>
  );
}

/** Never ticked beforehand, also when it shows again after a withdrawal. */
function Consent({ busy, onAgree }: { busy: boolean; onAgree: () => void }) {
  const [agreed, setAgreed] = useState(false);
  useLayoutEffect(() => () => setAgreed(false), []);
  return (
    <form
      className="ex-consent"
      onSubmit={(e) => {
        e.preventDefault();
        if (agreed && !busy) onAgree();
      }}
    >
      <label className="check">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>
          Zgadzam się na zapisywanie na moim koncie śladów treningu: ćwiczeń, odpowiedzi o uwadze i notatek, także
          tego, co dotyczy wiary i zdrowia psychicznego.
        </span>
      </label>
      <p className="ex-meta">
        Ślady są szyfrowane i trafiają do bazy w Unii Europejskiej (Frankfurt). Osoba prowadząca stronę ma klucz,
        więc technicznie może je odczytać. Zgodę wycofasz w <Link href="/ustawienia">ustawieniach</Link>, a ślady
        znikną wtedy z konta. Więcej: <Link href="/prywatnosc">prywatność</Link>.
      </p>
      <button type="submit" className="quiet" disabled={!agreed || busy}>Zapisuj na koncie</button>
    </form>
  );
}
