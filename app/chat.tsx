"use client";

// Chat with the Teardrop Witness: the conversation on screen, the message box and the two questions
// it may ask. How a message travels to the Witness and back is in send-turn.ts.

import Link from "next/link";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { endedWithTear } from "@/lib/chat-items";
import { reportOnce, reportStep } from "@/lib/steps";
import { Item } from "./chat-parts";
import { NewChatQuestion, TermsQuestion } from "./chat-questions";
import { MAX_MESSAGE_CHARS } from "@/lib/limits";
import {
  acceptTerms,
  onNewChatWanted,
  readSnapshot,
  termsAccepted,
} from "./chat-storage";
import TearsOffer from "./tears-offer";
import Starters from "./starters";
import {
  ALMOST_MISSED_HASH,
  REQUEST_PARAM,
  RETURN_TEAR_HASH,
  requestForHash,
  requestForTear,
  takeTearToReturn,
} from "./card-links";
import { openAhead, sendTurn } from "./send-turn";
import { useConversation } from "./use-conversation";

const PAUSE_MS = 6000;
/** `cardTitles` (id to the name a person uses, cardNames) lets a link from the deck name the card the person returns to. */
/** `welcome` is what stands above the question that greets a new conversation. */
export default function Chat({ welcome, cardTitles }: { welcome: ReactNode; cardTitles: Record<string, string> }) {
  const { items, saved, ready, loading, quiet, startTurn, reset } = useConversation();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [paused, setPaused] = useState(false);
  /** The server has been silent for long. */
  const [slow, setSlow] = useState(false);
  /** The Witness's reply whose gold line sounds, answering the person's trembling. */
  const [sounding, setSounding] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  /** The consent to the conversation is being asked, before the first message from this browser. */
  const [askingTerms, setAskingTerms] = useState(false);
  const termsButton = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const keepButton = useRef<HTMLButtonElement>(null);
  const newButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  // On a slow network the box can be written in before the page has woken up. Those words stay.
  useLayoutEffect(() => {
    const early = field.current?.value ?? "";
    if (!early.trim()) return;
    if (!readSnapshot()) reportOnce("typing-started");
    setInput(early);
  }, []);

  // Arriving from the calendar's "Porozmawiaj przy niej", the deck's "Wróć do tej karty" or the
  // tears' "Wróć do tej łzy", or an address with a request: the request waits in
  // the box, and the person sends it.
  // Also for a link on this very page, such as the card of the day in the welcome.
  useEffect(() => {
    const take = (event?: Event) => {
      const params = new URLSearchParams(location.search);
      const hash = location.hash.slice(1) || params.get(REQUEST_PARAM) || "";
      const tear = hash === RETURN_TEAR_HASH ? takeTearToReturn() : undefined;
      const request = tear ? requestForTear(tear, cardTitles) : requestForHash(hash, cardTitles);
      if (!request) return;
      // The front page's "Szepnij słowo", counted once a tab; returns from the deck, the calendar
      // and the tears come the same way and are not counted here.
      if (hash === ALMOST_MISSED_HASH) reportOnce("whisper-arrived");
      params.delete(REQUEST_PARAM);
      const query = params.toString();
      history.replaceState(null, "", location.pathname + (query ? `?${query}` : ""));
      // Words written before the page woke up are the person's own, and come first.
      if (event || !field.current?.value.trim()) setInput(request);
      field.current?.focus();
    };
    take();
    window.addEventListener("hashchange", take);
    return () => window.removeEventListener("hashchange", take);
  }, [cardTitles]);

  // An empty new conversation in front of the person, counted once a tab.
  useEffect(() => {
    if (ready && !loading && !items.length) reportOnce("chat-opened");
  }, [ready, loading, items.length]);

  // The box takes the focus on arrival only with a mouse or a trackpad: on a touch screen the keyboard
  // would cover the welcome before it has been seen.
  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) field.current?.focus();
  }, []);

  // The page itself scrolls, so the newest message is brought into view by moving the window.
  useEffect(() => {
    if (!items.length && !busy) return;
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
  }, [items, busy, slow]);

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
    setSounding(null);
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

  async function send(text: string) {
    const hadTear = items.some((item) => item.kind === "tear");
    const turn = startTurn();
    setBusy(true);
    setAsking(false);
    try {
      await sendTurn(text, turn, {
        hadTear,
        slow: setSlow,
        sound: setSounding,
        pause: () => setPaused(true),
        boxIsEmpty: () => !field.current?.value.trim(),
        putBack: setInput,
      });
    } finally {
      setBusy(false);
      field.current?.focus();
    }
  }

  // Said while the person still has the text in front of them, before anything is sent.
  const tooLong = input.trim().length > MAX_MESSAGE_CHARS;

  function submit(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (tooLong) return field.current?.focus();
    if (!text || busy || !ready) return;
    // The message waits in the box until the person has answered.
    if (!termsAccepted()) {
      reportStep("consent-shown");
      return setAskingTerms(true);
    }
    setInput("");
    void send(text);
  }

  function agreeAndSend() {
    reportStep("consent-given");
    acceptTerms();
    setAskingTerms(false);
    const text = input.trim();
    if (!text || tooLong || busy || !ready) return field.current?.focus();
    setInput("");
    void send(text);
  }

  function notNow() {
    reportStep("consent-later");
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

  return (
    <div className="chat">
      <h1 className="sr-only">Teardrop: rozmowa ze Świadkiem przy kartach</h1>
      {items.length === 0 && ready && <TearsOffer />}
      <main aria-live={quiet ? "off" : "polite"}>
        {items.length === 0 &&
          (loading ? (
            <p className="welcome">Wczytuję rozmowę…</p>
          ) : (
            <section className="welcome">
              {welcome}
              <p className="ask">Dobrze, że jesteś.</p>
              <p className="hint">Jedno zdanie wystarczy.</p>
            </section>
          ))}
        {/* Under the greeting, not down by the message box: for someone who came in and
            does not yet know what to write. */}
        {items.length === 0 && ready && !loading && (
          <Starters
            onPick={(text) => {
              reportStep("starter-picked");
              setInput(text);
              field.current?.focus();
            }}
          />
        )}
        {items.map((item, i) => (
          <Item
            key={item.kind === "witness" ? item.id : i}
            item={item}
            sounding={item.kind === "witness" && item.id === sounding}
            underTear={<Link className="more" href="/lzy">Twoje łzy</Link>}
          />
        ))}
        {waiting && <div className="msg witness pending" aria-label="Świadek pisze" />}
        {busy && slow && <p className="msg slow">To trwa dłużej niż zwykle.</p>}
      </main>

      <div className={`veil${paused ? " on" : ""}`} aria-hidden="true" />

      <div className="dock">
        {started && (
          <div className="chat-bar">
            {asking ? (
              <NewChatQuestion safeButton={keepButton} onStay={stay} onBegin={beginAgain} />
            ) : (
              <button ref={newButton} type="button" className="quiet" onClick={askToBeginAgain} disabled={busy}>
                Nowa rozmowa
              </button>
            )}
          </div>
        )}

        {askingTerms && (
          <div className="chat-bar">
            <TermsQuestion agreeButton={termsButton} onAgree={agreeAndSend} onLater={notNow} />
          </div>
        )}

        {tooLong && (
          <p className="too-long" role="status">
            Wiadomość jest za długa: {input.trim().length} znaków, a mieści się {MAX_MESSAGE_CHARS}.
          </p>
        )}
        <form className={`composer${paused ? " resting" : ""}`} onSubmit={submit} autoComplete="off">
          <label htmlFor="input" className="sr-only">Twoja wiadomość</label>
          <textarea
            id="input"
            ref={field}
            rows={1}
            value={input}
            onChange={(e) => {
              // The person's own first keystroke in an empty conversation, not a request or starter put in the box.
              if (!started && e.target.value.trim()) reportOnce("typing-started");
              if (ready && !busy && e.target.value.trim()) openAhead();
              setInput(e.target.value);
            }}
            onKeyDown={onKeyDown}
            placeholder="Napisz po swojemu…"
          />
          <button type="submit" aria-label="Wyślij" disabled={busy || !ready || !input.trim() || tooLong}>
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
