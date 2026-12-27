// The two questions the chat may ask, above the message box. When they open, and where the focus goes,
// is decided in chat.tsx.

import Link from "next/link";
import type { Ref } from "react";

/** Before a conversation that has not come to a tear is replaced by a new one. */
export function NewChatQuestion({ safeButton, onStay, onBegin }: {
  safeButton: Ref<HTMLButtonElement>;
  onStay: () => void;
  onBegin: () => void;
}) {
  return (
    <div className="confirm" role="group" aria-labelledby="new-question" onKeyDown={(e) => e.key === "Escape" && onStay()}>
      <p id="new-question">Ta rozmowa nie skończyła się łzą. Zacząć nową?</p>
      <div>
        <button ref={safeButton} type="button" className="primary" onClick={onStay}>Zostań przy tej</button>
        <button type="button" className="quiet" onClick={onBegin}>Zacznij nową</button>
      </div>
    </div>
  );
}

/** The consent to the conversation, before the first message from this browser. */
export function TermsQuestion({ agreeButton, onAgree, onLater }: {
  agreeButton: Ref<HTMLButtonElement>;
  onAgree: () => void;
  onLater: () => void;
}) {
  return (
    <section
      className="confirm terms"
      role="group"
      aria-labelledby="terms-question"
      onKeyDown={(e) => e.key === "Escape" && onLater()}
    >
      <p id="terms-question">
        Twoje wiadomości trafiają do Claude, sztucznej inteligencji firmy Anthropic z USA, także te o wierze i
        zdrowiu psychicznym. Bez konta rozmowa znika po 7 dniach. Teardrop jest dla osób od 16 lat.{" "}
        <Link href="/prywatnosc#rozmowa">Więcej</Link>
      </p>
      <div>
        <button ref={agreeButton} type="button" className="primary" onClick={onAgree}>
          Zgadzam się
        </button>
        <button type="button" className="quiet" onClick={onLater}>Nie teraz</button>
      </div>
    </section>
  );
}
