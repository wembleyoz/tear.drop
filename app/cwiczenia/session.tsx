"use client";

// One session on the whole screen: the window with the pane filling, how to do the exercise
// with the step that is on, the time left; then
// the question about attention and a trace, if the person wants to leave one.

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  clock, exerciseOf, FEELS, lightOf, minutesOf, nextChoice, NOTE_LIMIT, remainingOf, stepAt, withEntry, type Feel,
} from "@/lib/exercises/engine";
import ConfirmDelete from "../confirm-delete";
import { backInSight, draft, entryOf, path, pauseSession, quit, rate, refresh, resumeSession, tick, usePractice } from "./practice";
import RoseWindow from "./window";

export default function SessionScreen({ onSaved }: { onSaved: () => void }) {
  const { session, entries, now } = usePractice();
  const dialog = useRef<HTMLDialogElement>(null);
  /** Whether the window should be open: false while the page is hidden or the session is over. */
  const wanted = useRef(false);
  const running = session?.state === "running";
  const rating = session?.state === "rating";

  // Closed when the page is hidden behind another one, and open again on return.
  useLayoutEffect(() => {
    const element = dialog.current;
    wanted.current = true;
    if (element && !element.open) element.showModal();
    return () => {
      wanted.current = false;
      element?.close();
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(tick, 250);
    const seen = () => document.visibilityState === "visible" && backInSight();
    document.addEventListener("visibilitychange", seen);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", seen);
    };
  }, [running]);

  const exercise = session && exerciseOf(path, session.exercise);
  if (!session || !exercise) return null;
  const left = remainingOf(session, now);
  const step = stepAt(exercise, session.seconds, left);
  const filling = 1 - left / (session.seconds * 1000);

  return (
    <dialog
      ref={dialog}
      className="ex-session"
      aria-label={exercise.name}
      // Escape stops the clock, never the session. A browser may close the window all the same: it opens again.
      onCancel={(e) => {
        e.preventDefault();
        pauseSession();
      }}
      onClose={(e) => {
        if (!wanted.current || e.currentTarget.open) return;
        pauseSession();
        e.currentTarget.showModal();
      }}
    >
      <div className="ex-session-inside">
        {!rating && <RoseWindow path={path} entries={entries} chosen={session} filling={filling} />}
        {rating ? (
          <Rating onSaved={onSaved} />
        ) : (
          <div className="ex-now">
            {exercise.reading && (
              <figure className="ex-reading">
                <blockquote>{exercise.reading.text}</blockquote>
                <figcaption>{exercise.reading.note}</figcaption>
              </figure>
            )}
            <ol className="ex-steps">
              {exercise.steps.map((s, i) => <li key={s.text} aria-current={i === step ? "step" : undefined}>{s.text}</li>)}
            </ol>
            <p className="sr-only" aria-live="polite">{exercise.steps[step].text}</p>
            <p className="ex-clock" role="timer" aria-label="Pozostały czas">{clock(left)}</p>
            <div className="ex-actions">
              <button type="button" className="primary" autoFocus onClick={running ? pauseSession : resumeSession}>
                {running ? "Pauza" : "Wznów"}
              </button>
              <button type="button" className="quiet" onClick={quit}>Przerwij</button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}

function Rating({ onSaved }: { onSaved: () => void }) {
  const { session, entries, loaded, problem } = usePractice();
  const [feel, setFeel] = useState<Feel | null>(null);
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState(false);
  const question = useRef<HTMLHeadingElement>(null);
  const id = useId();

  useEffect(() => question.current?.focus(), []);
  if (session?.state !== "rating") return null;
  const exercise = exerciseOf(path, session.exercise)!;

  /** What this answer does: to the pane, and to what is proposed next. */
  function outcome(answer: Feel): string {
    const entry = entryOf(answer);
    if (!entry || !loaded) return "";
    const after = withEntry(entries, entry);
    const before = lightOf(path, entries, entry);
    const pane = before === "lit" ? "Szybka już świeci." : lightOf(path, after, entry) === "lit" ? "Szybka zapalona." : "Szybka rozjaśniona.";
    const next = nextChoice(path, after);
    return `${pane} Następnie: ${exerciseOf(path, next.exercise)?.name}, ${minutesOf(path, next.level)} min.`;
  }

  async function save() {
    if (!feel || busy) return;
    setBusy(true);
    setFailed("");
    const wrong = await rate(feel, onSaved);
    setBusy(false);
    setFailed(wrong);
  }

  return (
    <div className="ex-rating">
      <h2 ref={question} tabIndex={-1} id={`${id}q`}>Jak było z uwagą?</h2>
      <div className="ex-feels" role="radiogroup" aria-labelledby={`${id}q`}>
        {FEELS.map((f) => (
          <label key={f.id}>
            <input type="radio" name={id} checked={feel === f.id} onChange={() => setFeel(f.id)} />
            <span>
              <b>{f.label}</b>
              <small>{outcome(f.id)}</small>
            </span>
          </label>
        ))}
      </div>
      <label className="ex-question" htmlFor={`${id}n`}>{exercise.question}</label>
      <textarea
        id={`${id}n`}
        rows={3}
        maxLength={NOTE_LIMIT}
        placeholder="Notatka, jeśli chcesz"
        value={session.note}
        readOnly={busy}
        onChange={(e) => draft(e.target.value)}
      />
      {(failed || (!loaded && problem)) && <p className="problem" role="alert">{failed || problem}</p>}
      <div className="ex-actions">
        <button type="button" className="primary" disabled={!feel || !loaded || busy} onClick={save}>
          {busy ? "Zapisuję…" : "Zapisz ślad"}
        </button>
        {!loaded && problem && <button type="button" className="quiet" onClick={refresh}>Połącz jeszcze raz</button>}
        {!busy && <ConfirmDelete
          label="Odrzuć"
          question="Odrzucić tę sesję? Nie zostanie po niej ślad."
          keep="Zostaw"
          confirm="Odrzuć"
          onConfirm={async () => {
            quit();
            return true;
          }}
        />}
      </div>
    </div>
  );
}
