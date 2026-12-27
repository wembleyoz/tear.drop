// One message on its way to the Witness: starts the conversation when there is none yet, sends the
// person's words and puts what streams back on the screen. The server holds the API key and answers
// the agent's tools. What it needs from the chat it is given, so it runs in tests without a page.

import { storedCampaign } from "@/lib/campaign";
import { TERMS_VERSION } from "@/lib/consent";
import { reportStep } from "@/lib/steps";
import type { UiEvent } from "@/lib/witness";
import {
  forgetToken,
  keepTear,
  keepToken,
  readToken,
  setCurrentConversation,
  termsAccepted,
  touchHistory,
} from "./chat-storage";
import type { Turn } from "./use-conversation";

/** Without a sign from the server for this long, a line says that it takes longer than usual. */
const SLOW_MS = 30_000;
/** And for this long, the connection is given up. The server itself never takes more than 60 s, so an
 *  answer is not coming any more; sooner, a message sent again could reach the Witness twice. */
const GIVE_UP_MS = 90_000;
/** A conversation opened ahead that has not come by then is not waited for any longer. */
const AHEAD_WAIT_MS = 15_000;
/** And one opened this long ago is not used: the server deletes old ones that nobody saved. */
const AHEAD_KEPT_MS = 30 * 60_000;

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

/** How long the server may be silent: first a line says so, then the connection is given up. */
function patience(slow: (slow: boolean) => void) {
  const connection = new AbortController();
  let slowTimer: ReturnType<typeof setTimeout> | undefined;
  let giveUpTimer: ReturnType<typeof setTimeout> | undefined;
  const quietAgain = () => {
    clearTimeout(slowTimer);
    clearTimeout(giveUpTimer);
    slow(false);
  };
  /** Called at every sign from the server. Once the turn has finished, a silence is no longer named. */
  const heard = (finished = false) => {
    quietAgain();
    if (!finished) slowTimer = setTimeout(() => slow(true), SLOW_MS);
    giveUpTimer = setTimeout(() => connection.abort(), GIVE_UP_MS);
  };
  return { signal: connection.signal, heard, quietAgain };
}

/** Starts a conversation and answers its token. `early` when no message is waiting for it yet. */
async function startConversation(signal: AbortSignal, early = false): Promise<string> {
  const start = fetch("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ terms: TERMS_VERSION, early }),
    signal,
  });
  const started = await unlessGivenUp(start, signal).catch((error) => {
    reloadBotCheck();
    throw error;
  });
  if (!started.ok) throw new Said(await errorMessage(started));
  return (await started.json()).token;
}

/** The conversation opened ahead, until a message takes it. Held in memory only. */
let ahead: { token: Promise<string>; at: number } | null = null;

/** Opens a conversation while the person is still writing, so that the first message does not wait for
 *  it. Only for someone who has already agreed to the conversation in this browser. It is empty, and
 *  nothing of what is being written goes with it. Tried once: when it fails, the message opens its own. */
export function openAhead(): void {
  if (ahead && Date.now() - ahead.at < AHEAD_KEPT_MS) return;
  if (readToken() || !termsAccepted()) return;
  const token = startConversation(AbortSignal.timeout(AHEAD_WAIT_MS), true);
  token.catch(() => {});
  ahead = { token, at: Date.now() };
}

/** The token of a new conversation: the one opened ahead, or else one started now. */
async function newConversation(signal: AbortSignal): Promise<string> {
  const mine = ahead;
  ahead = null;
  if (mine && Date.now() - mine.at < AHEAD_KEPT_MS) {
    try {
      return await unlessGivenUp(mine.token, signal);
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }
  return startConversation(signal);
}

/** What a turn needs from the chat around it. */
export type ChatHooks = {
  /** A tear has already come in this conversation. */
  hadTear: boolean;
  /** The server has been silent for long, or is heard again. */
  slow: (slow: boolean) => void;
  /** The gold line by this reply sounds. */
  sound: (replyId: string) => void;
  pause: () => void;
  /** Asked at the moment of a failure: the person may have started writing something else. */
  boxIsEmpty: () => boolean;
  /** Returns words that were not delivered to the box. */
  putBack: (text: string) => void;
};

/** Sends the message and writes what comes back. Never throws: what went wrong is said in the chat. */
export async function sendTurn(text: string, turn: Turn, chat: ChatHooks): Promise<void> {
  const own = { kind: "person", text } as const;
  turn.add(own);
  let saved = false;
  // Whether the server took the message. Until then its words can go back into the box.
  let taken = false;
  // The first message of a new conversation, and whether the Witness's first answer came.
  let opening = false;
  let answered = false;
  // The first tear of a conversation is counted once, beside its first message.
  let tearCounted = chat.hadTear;
  // The string belongs to the reply that answers the trembling: the one already written in this
  // turn, or else the next one to come.
  let lastReply: string | null = null;
  let trembleWaits = false;
  // Whether the turn came to its end. What fails after that takes nothing from the person.
  let finished = false;
  const { signal, heard, quietAgain } = patience(chat.slow);
  heard();
  try {
    let token = readToken();
    if (!token) {
      opening = true;
      reportStep("first-message");
      token = await newConversation(signal);
      if (turn.current()) keepToken(token);
      heard();
    }
    const res = await fetch("/api/turn", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // The campaign goes into the daily count with the first message the server hears.
      body: JSON.stringify({ token, text, campaign: storedCampaign() }),
      signal,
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
      heard(finished);
      if ((ev.type === "delta" || ev.type === "message") && ev.id !== lastReply) {
        lastReply = ev.id;
        if (trembleWaits && turn.current()) chat.sound(ev.id);
        trembleWaits = false;
      }
      if (ev.type === "delta") turn.writeWitness(ev.id, ev.text, false);
      else if (ev.type === "message") {
        turn.writeWitness(ev.id, ev.text, true);
        if (opening && !answered) {
          answered = true;
          reportStep("first-reply");
        }
      } else if (ev.type === "card") turn.add({ kind: "card", card: ev.card });
      else if (ev.type === "pause") {
        if (turn.current()) chat.pause();
      } else if (ev.type === "tremble") {
        if (lastReply && turn.current()) chat.sound(lastReply);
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
    const back = !taken && turn.current() && chat.boxIsEmpty();
    const lost = taken ? CUT_OFF : back ? NOT_SENT_IN_BOX : NOT_SENT;
    turn.add({ kind: "error", text: error instanceof Said ? error.message : lost });
    reportStep("chat-error");
    if (back) {
      chat.putBack(text);
      turn.takeBack(own);
    }
  } finally {
    quietAgain();
    if (saved) touchHistory();
  }
}
