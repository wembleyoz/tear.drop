"use client";

// A deletion that asks first. The safe answer gets the focus when the question opens, and the
// button it came from gets it back.

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

type Props = {
  /** The button that opens the question. */
  label: string;
  /** Drawn in place of the words; the label then only names the button. */
  icon?: ReactNode;
  /** Id of the element that says what the button is about, for screen readers. */
  about?: string;
  question: string;
  keep: string;
  confirm: string;
  /** Answers whether it was done. When it was not, the question stays open. */
  onConfirm: () => Promise<boolean>;
};

export default function ConfirmDelete({ label, icon, about, question, keep, confirm, onConfirm }: Props) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const keeper = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  const id = useId();

  // A question left open should not be waiting on return from another page.
  useLayoutEffect(() => () => setAsking(false), []);

  useEffect(() => {
    if (asking) keeper.current?.focus();
    else if (returnFocus.current) opener.current?.focus();
    returnFocus.current = false;
  }, [asking]);

  function stay() {
    if (busy) return;
    returnFocus.current = true;
    setAsking(false);
  }

  // Escape answers only the question: the menu it may be standing in stays open.
  function escape(e: KeyboardEvent) {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    stay();
  }

  async function go() {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  }

  if (!asking) {
    return (
      <button
        ref={opener}
        type="button"
        className={icon ? "entry-delete" : "quiet small"}
        aria-label={icon ? label : undefined}
        aria-describedby={about}
        onClick={() => setAsking(true)}
      >
        {icon ?? label}
      </button>
    );
  }
  return (
    <div className="confirm" role="group" aria-labelledby={id} onKeyDown={escape}>
      <p id={id}>{question}</p>
      <div className="choices">
        <button ref={keeper} type="button" className="primary" onClick={stay} disabled={busy}>{keep}</button>
        <button type="button" className="quiet" onClick={go} disabled={busy}>{confirm}</button>
      </div>
    </div>
  );
}
