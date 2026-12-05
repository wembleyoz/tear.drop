"use client";

// Chat with the Teardrop Witness. The server holds the API key and answers the agent's tools;
// this component only sends the person's words and renders what comes back.

import Link from "next/link";
import { Fragment, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { endedWithTear } from "@/lib/chat-items";
import type { UiEvent } from "@/lib/witness";
import { Item } from "./chat-parts";
import Drop from "./drop";
import { TERMS_VERSION } from "@/lib/consent";
import { acceptTerms, keepTear, onNewChatWanted, termsAccepted, TOKEN_KEY, touchHistory } from "./chat-storage";
import TearsOffer from "./tears-offer";
import Starters from "./starters";
import { requestForHash } from "./card-links";
import { useConversation } from "./use-conversation";
import { storedCampaign } from "@/lib/campaign";

const PAUSE_MS = 6000;

/** Reads `data: {...}` blocks from a streamed response. */
async function* readEvents(res: Response): AsyncGenerator<UiEvent> {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let cut;
    while ((cut = buffer.indexOf("\n\n")) >= 0) {
      const line = buffer.slice(0, cut).split("\n").find((l) => l.startsWith("data: "));
      buffer = buffer.slice(cut + 2);
      if (line) yield JSON.parse(line.slice(6));
    }
  }
}

async function errorMessage(res: Response): Promise<string> {
  try {
    return (await res.json()).error ?? "Coś poszło nie tak.";
  } catch {
    return "Coś poszło nie tak.";
  }
}

/** `cardTitles` (id to title) lets a link from the deck name the card the person returns to. */
export default function Chat({ welcome, cardTitles }: { welcome: ReactNode; cardTitles: Record<string, string> }) {
  const { items, saved, ready, loading, quiet, startTurn, reset } = useConversation();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [paused, setPaused] = useState(false);
  const [asking, setAsking] = useState(false);
  /** The consent to the conversation is being asked, before the first message from this browser. */
  const [askingTerms, setAskingTerms] = useState(false);
  const termsButton = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const keepButton = useRef<HTMLButtonElement>(null);
  const newButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  // Arriving from the calendar's "Porozmawiaj przy niej" or the deck's "Wróć do tej karty": the
  // request waits in the box, and the person sends it.
  // Also for a link on this very page, such as the card of the day in the welcome.
  useEffect(() => {
    const take = () => {
      const request = requestForHash(location.hash.slice(1), cardTitles);
      if (!request) return;
      history.replaceState(null, "", location.pathname + location.search);
      setInput(request);
      field.current?.focus();
    };
    take();
    window.addEventListener("hashchange", take);
    return () => window.removeEventListener("hashchange", take);
  }, [cardTitles]);

  // The page itself scrolls, so the newest message is brought into view by moving the window.
  useEffect(() => {
    if (!items.length && !busy) return;
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
  }, [items, busy]);

  useEffect(() => {
    if (!paused) return;
    const t = setTimeout(() => {
      setPaused(false);
      field.current?.focus();
    }, PAUSE_MS);
    return () => clearTimeout(t);
  }, [paused]);

  // A question left open should not be waiting on return from another page.
  useLayoutEffect(() => () => setAsking(false), []);

  // The safe answer gets the focus when the question opens, and the button it came from when it closes.
  useEffect(() => {
    if (asking) keepButton.current?.focus();
    else if (returnFocus.current) {
      // On a wide screen the button below the conversation is hidden: the menu has its own.
      if (newButton.current?.offsetParent) newButton.current.focus();
      else field.current?.focus();
    }
    returnFocus.current = false;
  }, [asking]);

  function beginAgain() {
    setAsking(false);
    setPaused(false);
    reset();
    field.current?.focus();
  }

  // Asked only when something would be lost: a conversation saved to the account stays in the
  // history, and one that came to a tear has what it was for.
  function askToBeginAgain() {
    if (saved || endedWithTear(items)) beginAgain();
    else setAsking(true);
  }

  function stay() {
    returnFocus.current = true;
    setAsking(false);
  }

  const wantedFromMenu = useEffectEvent(() => {
    if (busy) return;
    if (items.some((item) => item.kind === "person")) askToBeginAgain();
    else field.current?.focus();
  });

  // Only once the earlier conversation is back, so that it is the one asked about.
  useEffect(() => {
    if (ready) return onNewChatWanted(() => wantedFromMenu());
  }, [ready]);

  /** One turn: a message the person sends (`text`), or one of their messages kept as a tear (`keep`). */
  async function send(text: string, { keep = false } = {}) {
    const turn = startTurn();
    setBusy(true);
    setAsking(false);
    if (!keep) turn.add({ kind: "person", text });
    let saved = false;
    try {
      let token = sessionStorage.getItem(TOKEN_KEY);
      if (!token) {
        if (keep) throw new Error("Ta rozmowa już się skończyła. Możesz zacząć nową.");
        const started = await fetch("/api/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ terms: TERMS_VERSION, campaign: storedCampaign() }),
        });
        if (!started.ok) throw new Error(await errorMessage(started));
        token = (await started.json()).token as string;
        if (turn.current()) sessionStorage.setItem(TOKEN_KEY, token);
      }
      const res = await fetch("/api/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(keep ? { token, keep: text } : { token, text }),
      });
      if (res.status === 401 && turn.current()) sessionStorage.removeItem(TOKEN_KEY);
      if (!res.ok) throw new Error(await errorMessage(res));
      saved = res.headers.get("X-Teardrop-Saved") === "1";
      turn.setSaved(saved);

      for await (const ev of readEvents(res)) {
        if (ev.type === "delta") turn.writeWitness(ev.id, ev.text, false);
        else if (ev.type === "message") turn.writeWitness(ev.id, ev.text, true);
        else if (ev.type === "card") turn.add({ kind: "card", card: ev.card });
        else if (ev.type === "pause") {
          if (turn.current()) setPaused(true);
        } else if (ev.type === "tear") {
          const { type, saved, ...tear } = ev;
          void type;
          // A tear that did not reach an account stays in this browser.
          if (!saved) keepTear(tear);
          turn.add({ kind: "tear", tear });
        } else if (ev.type === "error") {
          turn.add({ kind: "error", text: ev.message });
          if (ev.ended && turn.current()) sessionStorage.removeItem(TOKEN_KEY);
        }
      }
    } catch (error) {
      turn.add({ kind: "error", text: (error as Error).message || "Coś poszło nie tak." });
    } finally {
      if (saved) touchHistory();
      setBusy(false);
      field.current?.focus();
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy || !ready) return;
    // The message waits in the box until the person has answered.
    if (!termsAccepted()) return setAskingTerms(true);
    setInput("");
    void send(text);
  }

  function agreeAndSend() {
    acceptTerms();
    setAskingTerms(false);
    const text = input.trim();
    if (!text || busy || !ready) return field.current?.focus();
    setInput("");
    void send(text);
  }

  function notNow() {
    setAskingTerms(false);
    field.current?.focus();
  }

  useEffect(() => {
    if (askingTerms) termsButton.current?.focus();
  }, [askingTerms]);

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      e.currentTarget.form?.requestSubmit();
    }
  }

  const last = items[items.length - 1];
  const waiting = busy && !(last?.kind === "witness" && !last.final);
  const started = items.some((item) => item.kind === "person");
  // The person may keep a message of theirs as a tear themselves: any since the last tear, once the
  // Witness has answered it. The last one says so in words, the earlier ones only show the drop.
  const lastPerson = items.findLastIndex((item) => item.kind === "person");
  const lastTear = items.findLastIndex((item) => item.kind === "tear");
  const answered = (i: number) => items.slice(i + 1).some((item) => item.kind === "witness");
  const canKeep = (i: number) => !busy && !paused && i > lastTear && answered(i);

  return (
    <div className="chat">
      <h1 className="sr-only">Teardrop: rozmowa ze Świadkiem przy kartach</h1>
      {items.length === 0 && ready && <TearsOffer />}
      <main aria-live={quiet ? "off" : "polite"}>
        {items.length === 0 && (loading ? <p className="welcome">Wczytuję rozmowę…</p> : welcome)}
        {items.map((item, i) => (
          <Fragment key={item.kind === "witness" ? item.id : i}>
            <Item item={item} underTear={<Link className="more" href="/lzy">Twoje łzy</Link>} />
            {item.kind === "person" && canKeep(i) && (
              <div className="keep-tear">
                <button
                  type="button"
                  aria-label={i === lastPerson ? undefined : `Zachowaj jako łzę: ${item.text}`}
                  title={i === lastPerson ? undefined : "Zachowaj jako łzę"}
                  onClick={() => void send(item.text, { keep: true })}
                >
                  <Drop />
                  {i === lastPerson && "Zachowaj jako łzę"}
                </button>
              </div>
            )}
          </Fragment>
        ))}
        {waiting && <div className="msg witness pending" aria-label="Świadek pisze" />}
      </main>

      <div className={`veil${paused ? " on" : ""}`} aria-hidden="true" />

      <div className="dock">
        {started && (
          <div className="chat-bar">
            {asking ? (
              <div className="confirm" role="group" aria-labelledby="new-question" onKeyDown={(e) => e.key === "Escape" && stay()}>
                <p id="new-question">Ta rozmowa nie skończyła się łzą. Zacząć nową?</p>
                <div>
                  <button ref={keepButton} type="button" className="primary" onClick={stay}>Zostań przy tej</button>
                  <button type="button" className="quiet" onClick={beginAgain}>Zacznij nową</button>
                </div>
              </div>
            ) : (
              <button ref={newButton} type="button" className="quiet" onClick={askToBeginAgain} disabled={busy}>
                Nowa rozmowa
              </button>
            )}
          </div>
        )}

        {items.length === 0 && ready && !loading && (
          <Starters
            onPick={(text) => {
              setInput(text);
              field.current?.focus();
            }}
          />
        )}

        {askingTerms && (
          <div className="chat-bar">
            <section
              className="confirm terms"
              role="group"
              aria-labelledby="terms-question"
              onKeyDown={(e) => e.key === "Escape" && notNow()}
            >
              <p id="terms-question">
                Zanim zaczniesz: rozmowę prowadzi model Claude firmy Anthropic (Stany Zjednoczone) i tam trafia to, co
                piszesz, także to, co dotyczy wiary i zdrowia psychicznego. Rozmowa, której nie zapisujesz na koncie, jest
                usuwana po 7 dniach. Zgadzając się, potwierdzasz też, że masz co najmniej 16 lat.{" "}
                <Link href="/prywatnosc#rozmowa">Więcej</Link>
              </p>
              <div>
                <button ref={termsButton} type="button" className="primary" onClick={agreeAndSend}>
                  Zgadzam się i zaczynam
                </button>
                <button type="button" className="quiet" onClick={notNow}>Nie teraz</button>
              </div>
            </section>
          </div>
        )}

        <form className={`composer${paused ? " resting" : ""}`} onSubmit={submit} autoComplete="off">
          <label htmlFor="input" className="sr-only">Twoja wiadomość</label>
          <textarea
            id="input"
            ref={field}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            autoFocus
          />
          <button type="submit" aria-label="Wyślij" disabled={busy || !ready || !input.trim()}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16V4.5M5 9.25L10 4.25l5 5" /></svg>
          </button>
        </form>
        {/* The EU AI Act asks that people know from the first message that they talk to an AI. */}
        <p className="ai-note">
          Świadek to sztuczna inteligencja, a nie człowiek. W kryzysie: <span className="nowrap">116 123</span> albo 112.
        </p>
      </div>
    </div>
  );
}
