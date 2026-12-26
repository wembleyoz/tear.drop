"use client";

// The exercises: the rose window beside the chosen exercise, the four stages, and the traces left
// after each session. No counts and no scores, only light (the author's decision, 2026-12-25).

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth/client";
import { exerciseOf, lightOf, nextChoice, type Choice, type Entry, type Light } from "@/lib/exercises/engine";
import Journal from "./journal";
import { follow, path, pauseSession, refresh, start, usePractice } from "./practice";
import SessionScreen from "./session";
import RoseWindow, { glass } from "./window";

const LIGHT_NAMES: Record<Light, string> = { dark: "ciemna", dim: "rozjaśniona", lit: "zapalona" };
const same = (a: Choice, b: Choice) => a.exercise === b.exercise && a.level === b.level;

export default function Exercises() {
  const { loaded, problem, entries, session } = usePractice();
  const { data: signedIn, isPending } = authClient.useSession();
  const owner = signedIn?.user.id ?? null;
  /** Null: what the page proposes. */
  const [picked, setPicked] = useState<Choice | null>(null);
  const [said, setSaid] = useState("");
  const name = useRef<HTMLHeadingElement>(null);
  const begin = useRef<HTMLButtonElement>(null);
  const proposed = nextChoice(path, entries);
  const choice = picked ?? proposed;

  useEffect(() => {
    if (!isPending) follow(owner);
  }, [isPending, owner]);

  // Another page came on screen: the exercise waits in a pause, without its bells.
  useLayoutEffect(
    () => () => {
      pauseSession();
      setSaid("");
    },
    [],
  );

  // Back from the session to the button that starts the next one. After a trace the window comes into
  // view, so that the person sees its new light.
  const top = useRef<HTMLDivElement>(null);
  const left = useRef(false);
  const inSession = session !== null;
  const wasInSession = useRef(false);
  useEffect(() => {
    if (wasInSession.current && !inSession) {
      begin.current?.focus({ preventScroll: true });
      (left.current ? top.current : begin.current)?.scrollIntoView({ block: left.current ? "start" : "nearest" });
      left.current = false;
    }
    wasInSession.current = inSession;
  }, [inSession]);

  function choose(next: Choice) {
    setSaid("");
    setPicked(same(next, proposed) ? null : next);
  }

  /** From the list or the window: the exercise is then shown, on a phone further up the page. */
  function open(next: Choice) {
    choose(next);
    name.current?.focus({ preventScroll: true });
    name.current?.scrollIntoView({ block: "nearest" });
  }

  return (
    <>
      <div ref={top} className="ex-band ex-top">
        <RoseWindow path={path} entries={entries} chosen={loaded ? choice : null} onChoose={loaded ? open : undefined} />
        <section className="ex-chosen" aria-labelledby="ex-name">
          {loaded ? (
            <Chosen
              choice={choice}
              isProposed={same(choice, proposed)}
              nameRef={name}
              beginRef={begin}
              said={said}
              onLevel={(level) => choose({ ...choice, level })}
              onProposed={() => open(proposed)}
              onStart={() => {
                setSaid("");
                start(choice);
              }}
            />
          ) : (
            <>
              <p className={problem ? "problem" : "lead"} id="ex-name" role="status">{problem || "Chwila…"}</p>
              {problem && <button type="button" className="quiet" onClick={refresh}>Spróbuj jeszcze raz</button>}
            </>
          )}
        </section>
      </div>

      <Stages entries={entries} chosen={choice.exercise} ready={loaded} onChoose={(exercise) => open({ exercise, level: firstOpen(entries, exercise) })} />
      {loaded && <Journal entries={entries} />}
      {session && (
        <SessionScreen
          key={session.id}
          onSaved={() => {
            left.current = true;
            setPicked(null);
            setSaid("Ślad zapisany.");
          }}
        />
      )}
    </>
  );
}

/** The first length of an exercise that is not lit yet, or the longest. */
function firstOpen(entries: Entry[], exercise: string) {
  const level = path.levels.find((l) => lightOf(path, entries, { exercise, level: l.id }) !== "lit");
  return (level ?? path.levels[path.levels.length - 1]).id;
}

type ChosenProps = {
  choice: Choice;
  isProposed: boolean;
  nameRef: React.Ref<HTMLHeadingElement>;
  beginRef: React.Ref<HTMLButtonElement>;
  said: string;
  onLevel: (level: Choice["level"]) => void;
  onProposed: () => void;
  onStart: () => void;
};

function Chosen({ choice, isProposed, nameRef, beginRef, said, onLevel, onProposed, onStart }: ChosenProps) {
  const group = useId();
  const exercise = exerciseOf(path, choice.exercise)!;
  const stage = path.stages.find((s) => s.id === exercise.stage)!;
  return (
    <>
      <p className="ex-said" role="status">{said}</p>
      <p className="ex-stage">
        <i style={{ background: `var(--pane-${stage.id})` }} aria-hidden="true" />
        Etap „{stage.name}”
      </p>
      <h2 id="ex-name" ref={nameRef} tabIndex={-1}>{exercise.name}</h2>
      <p className="ex-why">{exercise.why}</p>
      <fieldset className="ex-levels">
        <legend className="sr-only">Długość</legend>
        {path.levels.map((level) => (
          <label key={level.id}>
            <input type="radio" name={group} checked={choice.level === level.id} onChange={() => onLevel(level.id)} />
            <span>{level.minutes} min</span>
          </label>
        ))}
      </fieldset>
      <div className="ex-actions">
        <button ref={beginRef} type="button" className="primary" onClick={onStart}>Zacznij ćwiczenie</button>
        {!isProposed && (
          <button type="button" className="ex-plain" onClick={onProposed}>Wróć do proponowanego</button>
        )}
      </div>
    </>
  );
}

type StagesProps = { entries: Entry[]; chosen: string; ready: boolean; onChoose: (exercise: string) => void };

function Stages({ entries, chosen, ready, onChoose }: StagesProps) {
  return (
    <section className="ex-band ex-deep" aria-labelledby="ex-stages">
      <h2 id="ex-stages" className="sr-only">Wszystkie ćwiczenia</h2>
      <p className="ex-intro">
        Idź po kolei albo zacznij, gdzie chcesz. Gdy robi się ciężko, otwórz oczy i przerwij. To też jest dobra decyzja.
      </p>
      <div className="ex-stages">
        {path.stages.map((stage) => (
          <section key={stage.id} aria-labelledby={`ex-stage-${stage.id}`}>
            <h3 id={`ex-stage-${stage.id}`}>{stage.name}</h3>
            <p>{stage.lead}</p>
            <ul>
              {path.exercises.filter((e) => e.stage === stage.id).map((exercise) => {
                const lights = path.levels.map((l) => ({ ...l, light: lightOf(path, entries, { exercise: exercise.id, level: l.id }) }));
                return (
                  <li key={exercise.id}>
                    <button
                      type="button"
                      disabled={!ready}
                      aria-pressed={ready && chosen === exercise.id}
                      onClick={() => onChoose(exercise.id)}
                    >
                      <span>{exercise.name}</span>
                      <span className="ex-panes" aria-hidden="true">
                        {lights.map((l) => <i key={l.id} data-light={l.light} style={{ background: glass(stage.id, l.light) }} />)}
                      </span>
                      <span className="sr-only">
                        {`. Szybki: ${lights.map((l) => `${l.minutes} min ${LIGHT_NAMES[l.light]}`).join(", ")}`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
