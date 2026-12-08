"use client";

// The name of a saved conversation, above its transcript, which the person may change. The menu
// keeps showing names only; changing one happens here, on the conversation itself.

import { PenLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cleanTitle, MAX_TITLE_CHARS } from "@/lib/conversation-title";
import { markDataChanged } from "../../chat-storage";

const FAILED = "Nie udało się zmienić nazwy. Spróbuj jeszcze raz za chwilę.";

export default function Title({ id, title, onRenamed }: { id: string; title: string | null; onRenamed: (title: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (editing) input.current?.select();
    else if (returnFocus.current) opener.current?.focus();
    returnFocus.current = false;
  }, [editing]);

  function open() {
    setValue(title ?? "");
    setProblem("");
    setEditing(true);
  }

  function close() {
    returnFocus.current = true;
    setEditing(false);
  }

  async function save() {
    const next = cleanTitle(value);
    if (!next) {
      setProblem("Nazwa nie może być pusta.");
      input.current?.focus();
      return;
    }
    if (next === title) return close();
    setBusy(true);
    setProblem("");
    const response = await fetch(`/api/conversations/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: next }),
    }).catch(() => null);
    const body: { title?: string; error?: string } | null = (await response?.json().catch(() => null)) ?? null;
    setBusy(false);
    if (!response?.ok || !body?.title) {
      setProblem(body?.error ?? FAILED);
      input.current?.focus();
      return;
    }
    onRenamed(body.title);
    // The menu reads its list again, so the new name shows there too.
    markDataChanged();
    close();
  }

  if (editing) {
    return (
      <form
        className="rename"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && !busy) close();
        }}
      >
        <input
          ref={input}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={MAX_TITLE_CHARS}
          aria-label="Nazwa rozmowy"
          enterKeyHint="done"
          disabled={busy}
        />
        <div className="choices">
          <button type="submit" className="primary" disabled={busy}>Zapisz</button>
          <button type="button" className="quiet" onClick={close} disabled={busy}>Anuluj</button>
        </div>
        <p className="problem" role="alert">{problem}</p>
      </form>
    );
  }

  return title ? (
    <div className="called-row">
      <h2 className="called">{title}</h2>
      <button ref={opener} type="button" className="rename-open" onClick={open} aria-label="Zmień nazwę rozmowy" title="Zmień nazwę">
        <PenLine aria-hidden="true" />
      </button>
    </div>
  ) : (
    <p className="called-row">
      <button ref={opener} type="button" className="quiet small" onClick={open}>Nadaj nazwę</button>
    </p>
  );
}
