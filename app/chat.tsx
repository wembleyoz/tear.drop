"use client";

// Chat with the Teardrop Witness. The server holds the API key and answers the agent's tools;
// this component only sends the person's words and renders what comes back.

import Link from "next/link";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { endedWithTear } from "@/lib/chat-items";
import { reportOnce, reportStep } from "@/lib/steps";
import type { UiEvent } from "@/lib/witness";
import { Item } from "./chat-parts";
import { TERMS_VERSION } from "@/lib/consent";
import { MAX_MESSAGE_CHARS } from "@/lib/limits";
import {
  acceptTerms,
  forgetToken,
  keepTear,
  keepToken,
  onNewChatWanted,
  readSnapshot,
  readToken,
  setCurrentConversation,
  termsAccepted,
  touchHistory,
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
import { useConversation } from "./use-conversation";
import { storedCampaign } from "@/lib/campaign";

const PAUSE_MS = 6000;
/** Without a sign from the server for this long, a line says that it takes longer than usual. */
const SLOW_MS = 30_000;
/** And for this long, the connection is given up. The server itself never takes more than 60 s, so an
 *  answer is not coming any more; sooner, a message sent again could reach the Witness twice. */
const GIVE_UP_MS = 90_000;

const NOT_SENT_IN_BOX = "Połączenie się urwało. Twoje słowa są w polu, spróbuj za chwilę.";
const NOT_SENT = "Połączenie się urwało. Spróbuj wysłać wiadomość jeszcze raz.";
const CUT_OFF = "Odpowiedź się urwała. Możesz pisać dalej.";
const TEAR_NOT_KEPT = "Ta przeglądarka nie pozwala zapisać łzy. Zniknie po zamknięciu strony.";

/** What the server itself said. Any other failure carries the browser's own words, often in English. */
class Said extends Error {}

/** Waits for something only until the connection is given up. BotID stands in front of the start of a
 *  conversation and waits for its own script first, which the request's own signal does not reach. */
function unlessGivenUp<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  return Promise.race([
    work,
    new Promise<never>((_, reject) => {
      signal.addEventListener("abort", () => reject(new Error("given up")), { once: true });
    }),
  ]);
}

/** After a failed load BotID leaves its script's tag in the page, takes it for loaded, and the next try
 *  waits for it in vain. Without the tag the script is loaded again. */
const reloadBotCheck = () => document.querySelector('script[src*="/a-4-a/c.js"]')?.remove();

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
    const turn = startTurn();
    setBusy(true);
    setAsking(false);
    const own = { kind: "person", text } as const;
    turn.add(own);
    let saved = false;
    // Whether the server took the message. Until then its words can go back into the box.
    let taken = false;
    // The first message of a new conversation, and whether the Witness's first answer came.
    let opening = false;
    let answered = false;
    // The string belongs to the reply that answers the trembling: the one already written in this
    // turn, or else the next one to come.
    // The first tear of a conversation is counted once, beside its first message.
    let tearCounted = items.some((item) => item.kind === "tear");
    let lastReply: string | null = null;
    let trembleWaits = false;
    // Whether the turn came to its end. What fails after that takes nothing from the person.
    let finished = false;
    const connection = new AbortController();
    let slowTimer: ReturnType<typeof setTimeout> | undefined;
    let giveUpTimer: ReturnType<typeof setTimeout> | undefined;
    const quietAgain = () => {
      clearTimeout(slowTimer);
      clearTimeout(giveUpTimer);
      setSlow(false);
    };
    /** Called at every sign from the server. */
    const heard = () => {
      quietAgain();
      if (!finished) slowTimer = setTimeout(() => setSlow(true), SLOW_MS);
      giveUpTimer = setTimeout(() => connection.abort(), GIVE_UP_MS);
    };
    heard();
    try {
      let token = readToken();
      if (!token) {
        opening = true;
        reportStep("first-message");
        const start = fetch("/api/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ terms: TERMS_VERSION, campaign: storedCampaign() }),
          signal: connection.signal,
        });
        const started = await unlessGivenUp(start, connection.signal).catch((error) => {
          reloadBotCheck();
          throw error;
        });
        if (!started.ok) throw new Said(await errorMessage(started));
        token = (await started.json()).token as string;
        if (turn.current()) keepToken(token);
        heard();
      }
      const res = await fetch("/api/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, text }),
        signal: connection.signal,
      });
      if (res.status === 401 && turn.current()) forgetToken();
      if (!res.ok) throw new Said(await errorMessage(res));
      taken = true;
      saved = res.headers.get("X-Teardrop-Saved") === "1";
      turn.setSaved(saved);
      const conversationId = res.headers.get("X-Teardrop-Conversation");
      if (conversationId && turn.current()) setCurrentConversation(conversationId);

      for await (const ev of readEvents(res)) {
        if (ev.type === "done" || ev.type === "error") finished = true;
        heard();
        if ((ev.type === "delta" || ev.type === "message") && ev.id !== lastReply) {
          lastReply = ev.id;
          if (trembleWaits && turn.current()) setSounding(ev.id);
          trembleWaits = false;
        }
        if (ev.type === "delta") turn.writeWitness(ev.id, ev.text, false);
        else if (ev.type === "message") {
          turn.writeWitness(ev.id, ev.text, true);
          if (opening && !answered) {
            answered = true;
            reportStep("first-reply");
          }
        }
        else if (ev.type === "card") turn.add({ kind: "card", card: ev.card });
        else if (ev.type === "pause") {
          if (turn.current()) setPaused(true);
        } else if (ev.type === "tremble") {
          if (lastReply && turn.current()) setSounding(lastReply);
          else trembleWaits = true;
        } else if (ev.type === "tear") {
          const { type, saved, ...tear } = ev;
          void type;
          // A tear that did not reach an account stays in this browser.
          const kept = saved || keepTear(tear);
          turn.add({ kind: "tear", tear });
          if (!kept) turn.add({ kind: "error", text: TEAR_NOT_KEPT });
          if (!tearCounted) {
            tearCounted = true;
            reportStep("first-tear");
          }
        } else if (ev.type === "error") {
          turn.add({ kind: "error", text: ev.message });
          reportStep("chat-error");
          if (ev.ended && turn.current()) forgetToken();
        }
      }
      if (!finished) throw new Error("the stream closed before the turn ended");
    } catch (error) {
      if (finished) return;
      // Nothing was delivered, so nothing is lost: the words return to the box, unless the person
      // has started writing something else there meanwhile.
      const back = !taken && turn.current() && !field.current?.value.trim();
      const lost = taken ? CUT_OFF : back ? NOT_SENT_IN_BOX : NOT_SENT;
      turn.add({ kind: "error", text: error instanceof Said ? error.message : lost });
      reportStep("chat-error");
      if (back) {
        setInput(text);
        turn.takeBack(own);
      }
    } finally {
      quietAgain();
      if (saved) touchHistory();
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
              <p className="ask">Z czym przychodzisz?</p>
              <p className="hint">Jedno zdanie wystarczy.</p>
            </section>
          ))}
        {/* Under the question they answer, not down by the message box: for someone who came in and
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

        {askingTerms && (
          <div className="chat-bar">
            <section
              className="confirm terms"
              role="group"
              aria-labelledby="terms-question"
              onKeyDown={(e) => e.key === "Escape" && notNow()}
            >
              <p id="terms-question">
                Twoje wiadomości trafiają do Claude, sztucznej inteligencji firmy Anthropic z USA, także te o wierze i
                zdrowiu psychicznym. Bez konta rozmowa znika po 7 dniach. Teardrop jest dla osób od 16 lat.{" "}
                <Link href="/prywatnosc#rozmowa">Więcej</Link>
              </p>
              <div>
                <button ref={termsButton} type="button" className="primary" onClick={agreeAndSend}>
                  Zgadzam się
                </button>
                <button type="button" className="quiet" onClick={notNow}>Nie teraz</button>
              </div>
            </section>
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
