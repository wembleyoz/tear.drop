"use client";

// On the privacy page: whether this browser has agreed to the conversation, and the way to withdraw.

import { useTermsAccepted, withdrawTerms } from "../chat-storage";

export default function TermsChoice() {
  const accepted = useTermsAccepted();
  if (accepted === null) return null;
  return (
    <p className="choice-line">
      {accepted ? (
        <>
          W tej przeglądarce zgoda na rozmowę jest udzielona.{" "}
          <button type="button" className="quiet" onClick={withdrawTerms}>Wycofaj zgodę na rozmowę</button>
        </>
      ) : (
        "W tej przeglądarce zgoda na rozmowę nie jest udzielona. Strona zapyta o nią przed pierwszą wiadomością."
      )}
    </p>
  );
}
