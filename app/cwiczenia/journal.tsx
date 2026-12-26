"use client";

// The traces left after sessions, newest first: those on the account and those in this browser.

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { entriesOf, exerciseOf, FEELS, minutesOf, NOTE_LIMIT, type Entry } from "@/lib/exercises/engine";
import { sayDayAndTime } from "../dates";
import Keeping from "./account";
import { changeNote, isOnAccount, path, putBack, removeEntry } from "./practice";

const titleOf = (e: Entry) => `${exerciseOf(path, e.exercise)?.name}, ${minutesOf(path, e.level)} min`;
const feelOf = (e: Entry) => FEELS.find((f) => f.id === e.feel)?.label;
const whenOf = (e: Entry) => sayDayAndTime(new Date(e.endedAt).toISOString());

export default function Journal({ entries }: { entries: Entry[] }) {
  const mine = entriesOf(path, entries).reverse();
  const [removed, setRemoved] = useState<{ entry: Entry; wasOnAccount: boolean } | null>(null);
  const [said, setSaid] = useState("");
  const [problem, setProblem] = useState("");
  const undo = useRef<HTMLButtonElement>(null);
  const line = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(
    () => () => {
      setRemoved(null);
      setSaid("");
      setProblem("");
    },
    [],
  );

  // The deleted trace took its buttons with it, so the focus moves to the way back.
  useEffect(() => {
    if (removed) undo.current?.focus();
  }, [removed]);

  function say(text: string, wrong = "") {
    setSaid(text);
    setProblem(wrong);
  }

  async function remove(entry: Entry) {
    const wasOnAccount = isOnAccount(entry.id);
    const wrong = await removeEntry(entry.id);
    if (wrong) return say("", wrong);
    say("Ślad usunięty.");
    setRemoved({ entry, wasOnAccount });
  }

  async function bringBack() {
    if (!removed) return;
    const wrong = await putBack(removed.entry, removed.wasOnAccount);
    if (wrong) return say("", wrong);
    setRemoved(null);
    say("Ślad wrócił.");
    line.current?.focus();
  }

  async function copyAll() {
    setRemoved(null);
    const text = mine.map((e) => [whenOf(e), titleOf(e), feelOf(e), e.note].filter(Boolean).join("\n")).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      say("Skopiowano.");
    } catch {
      say("", "Nie udało się skopiować.");
    }
  }

  return (
    <section className="ex-band" aria-labelledby="ex-journal">
      <header className="ex-row">
        <h2 id="ex-journal">Dziennik śladów</h2>
        {mine.length > 0 && <button type="button" className="quiet" onClick={copyAll}>Kopiuj wszystko</button>}
      </header>
      <Keeping any={mine.length > 0} />
      <div className="ex-undo">
        <p ref={line} tabIndex={-1} className="status" role="status">{said}</p>
        {removed && <button ref={undo} type="button" className="quiet" onClick={bringBack}>Cofnij</button>}
      </div>
      {problem && <p className="problem" role="alert">{problem}</p>}
      {mine.length > 0 && (
        <ul className="ex-traces">
          {mine.map((entry) => (
            <Trace key={entry.id} entry={entry} onRemove={() => remove(entry)} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Trace({ entry, onRemove }: { entry: Entry; onRemove: () => Promise<void> }) {
  /** The note while it is changed, or null. */
  const [text, setText] = useState<string | null>(null);
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const wasEditing = useRef(false);
  const id = useId();
  const editing = text !== null;

  useEffect(() => {
    if (editing) field.current?.focus();
    else if (wasEditing.current) opener.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  async function save() {
    if (text === null || busy) return;
    setBusy(true);
    const wrong = await changeNote(entry.id, text);
    setBusy(false);
    setFailed(wrong);
    if (!wrong) setText(null);
  }

  async function removeThis() {
    setBusy(true);
    await onRemove();
    setBusy(false);
  }

  return (
    <li>
      <div>
        <h3 id={id}>{titleOf(entry)}</h3>
        <p className="ex-meta">{whenOf(entry)}{entry.feel && <><br />{feelOf(entry)}</>}</p>
      </div>
      {editing ? (
        <div>
          <textarea
            ref={field}
            rows={3}
            maxLength={NOTE_LIMIT}
            aria-label="Notatka"
            aria-describedby={id}
            value={text}
            readOnly={busy}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setText(null)}
          />
          {failed && <p className="problem" role="alert">{failed}</p>}
          <div className="ex-actions">
            <button type="button" className="quiet" disabled={busy} onClick={save}>Zapisz</button>
            <button type="button" className="ex-plain" onClick={() => setText(null)}>Anuluj</button>
          </div>
        </div>
      ) : (
        <div>
          {entry.note && <p className="ex-note">{entry.note}</p>}
          <div className="ex-actions">
            <button ref={opener} type="button" className="ex-plain" aria-describedby={id} onClick={() => setText(entry.note)}>
              {entry.note ? "Zmień notatkę" : "Dopisz notatkę"}
            </button>
            <button type="button" className="ex-plain" aria-describedby={id} disabled={busy} onClick={removeThis}>Usuń</button>
          </div>
        </div>
      )}
    </li>
  );
}
