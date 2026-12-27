// Conversation with the Teardrop Witness agent (Claude Managed Agents).
//
// The agent's definition (system prompt, custom tools, model) is kept in the repository and synced
// by app/agent.py. This file only runs sessions: it creates them within the cost limits, relays one
// turn at a time and answers the agent's custom tools from the deck.

import Anthropic from "@anthropic-ai/sdk";
import { config } from "./config";
import {
  cardForUi,
  drawCard,
  getCard,
  renderCard,
  renderSearch,
  searchDeck,
  tearForUi,
  type UiCard,
  type UiTear,
} from "./deck";
import { cardOfToday, todaysCardText } from "./daily";
import { tearRefusal, tearRefusedText, type TearContext } from "./tear-guard";
import { removedCounts } from "./removals";
import { capsReached, forEarlyStart, tallySessions } from "./session-caps";
import type { SessionsApi } from "./session-removal";
import type { SessionReader } from "./session-state";

/** What the browser receives, one JSON object per Server-Sent Event. */
export type UiEvent =
  | { type: "delta"; id: string; text: string } // text still being written (preview, may be partial)
  | { type: "message"; id: string; text: string } // final text of that message, replaces the preview
  | { type: "card"; card: UiCard }
  | { type: "pause" }
  | { type: "tremble" } // the gold line by this reply sounds once, like a plucked string
  | ({ type: "tear"; /** Kept on the person's account, so the browser need not keep it. */ saved?: boolean } & UiTear)
  | { type: "error"; message: string; ended?: boolean }
  | { type: "done" };

export class LimitError extends Error {}

/** What the person sees when a turn ends. A refusal (the model's safety classifier declined the reply) would
 *  otherwise end the turn with nothing on screen, so it gets a short line and the conversation stays open. */
export function idleEvent(reason: string | undefined): UiEvent {
  if (reason === "budget_reached") {
    return { type: "error", ended: true, message: "Ta rozmowa doszła do swojego końca. Możesz zacząć nową." };
  }
  if (reason === "refusal") {
    return { type: "error", message: "Świadek nie może teraz odpowiedzieć. Spróbuj powiedzieć to inaczej." };
  }
  // The session tried again on its own until it ran out of tries.
  if (reason === "retries_exhausted") {
    return { type: "error", message: "Coś przerwało rozmowę. Spróbuj napisać jeszcze raz." };
  }
  return { type: "done" };
}

/** The fields this file reads from stream and history events. The SDK's own union has 40+ members;
 *  one loose shape keeps the relay readable. */
type RawEvent = {
  type: string;
  id: string;
  name?: string;
  input?: Record<string, unknown>;
  content?: { type: string; text?: string }[];
  event_id?: string;
  delta?: { content?: { text?: string } };
  evaluated_permission?: string;
  error?: { type?: string; retry_status?: { type?: string } };
  stop_reason?: { type?: string };
};

let client: Anthropic | undefined;
export const anthropic = () => (client ??= new Anthropic({ apiKey: config.apiKey() }));

/** Counts items across pages, stopping as soon as the cap is reached. */
async function countUpTo(items: AsyncIterable<unknown>, cap: number): Promise<number> {
  let n = 0;
  for await (const item of items) {
    void item;
    if (++n >= cap) break;
  }
  return n;
}

/** The agent's sessions created before a moment, the oldest first, deleted ones aside. */
export async function* sessionsCreatedBefore(before: Date): AsyncGenerator<{ id: string; createdAt: Date }> {
  const list = anthropic().beta.sessions.list({
    agent_id: config.agentId(),
    "created_at[lt]": before.toISOString(),
    include_archived: true,
    order: "asc",
    limit: 100,
  });
  for await (const session of list) yield { id: session.id, createdAt: new Date(session.created_at) };
}

/** What deleting a session needs from the API. */
export const sessionsApi: SessionsApi = {
  remove: (id) => anthropic().beta.sessions.delete(id),
  status: async (id) => (await anthropic().beta.sessions.retrieve(id)).status,
  interrupt: (id) => anthropic().beta.sessions.events.send(id, { events: [{ type: "user.interrupt" }] }),
};

/** Throws a LimitError when the hourly or daily cap of new conversations is reached.
 *  Counting asks the API itself, so the caps hold across every server instance. Sessions deleted
 *  since are no longer listed there and are added from the database, when there is one. */
export async function checkCaps({ early = false } = {}): Promise<void> {
  const now = Date.now();
  const hourAgo = new Date(now - 3600_000);
  const dayAgo = new Date(now - 86_400_000);
  const whole = { hour: config.sessionsPerHour(), day: config.sessionsPerDay() };
  const caps = early ? forEarlyStart(whole) : whole;
  const list = anthropic().beta.sessions.list({
    agent_id: config.agentId(),
    "created_at[gte]": dayAgo.toISOString(),
    include_archived: true,
    order: "desc",
    limit: 100,
  });
  const [listed, deleted] = await Promise.all([tallySessions(list, hourAgo, caps), removedCounts(hourAgo, dayAgo)]);
  if (capsReached(listed, deleted, caps)) {
    throw new LimitError("Świadek ma teraz zbyt wiele rozmów. Spróbuj ponownie za jakiś czas.");
  }
}

/** Starts a conversation. The caller has checked the caps. */
export async function createSession(): Promise<string> {
  const session = await anthropic().beta.sessions.create({
    agent: config.agentId(),
    environment_id: config.environmentId(),
    title: "Teardrop",
    budget: { type: "limit", max_list_cost: { amount: String(config.sessionBudgetCents()), currency: "USD" } },
  });
  return session.id;
}

/** How many messages the person has sent in this conversation, counted up to the cap. */
export const countUserMessages = (sessionId: string, cap: number) =>
  countUpTo(anthropic().beta.sessions.events.list(sessionId, { types: ["user.message"], limit: 100 }), cap);

/** What continuing an earlier session needs to ask the API. */
export const sessionReader: SessionReader = {
  status: sessionsApi.status,
  lastStop: async (id) => {
    const page = await anthropic().beta.sessions.events.list(id, { types: ["session.status_idle"], order: "desc", limit: 1 });
    return (page.data[0] as unknown as RawEvent | undefined)?.stop_reason?.type;
  },
  userMessages: countUserMessages,
};

/** The card this conversation is working with: the last one drawn or opened (letter key cards
 *  excluded). Read from the session's own history, so it survives restarts and serverless instances. */
async function currentCard(sessionId: string) {
  const page = await anthropic().beta.sessions.events.list(sessionId, {
    types: ["agent.custom_tool_use", "user.custom_tool_result"],
    order: "desc",
    limit: 100,
  });
  for (const ev of page.data as unknown as RawEvent[]) {
    if (ev.type !== "user.custom_tool_result") continue;
    const text = (ev.content ?? []).map((b) => b.text ?? "").join("");
    const id = text.match(/^KARTA: .*\(id: ([\w-]+)\)/m)?.[1];
    const card = id ? getCard(id) : undefined;
    if (card && card.group !== "script") return card;
  }
  return undefined;
}

/** Answers one custom tool call: text for the agent, events for the browser. */
async function runTool(
  sessionId: string,
  name: string,
  input: Record<string, unknown> = {},
  tear?: TearContext,
): Promise<[string, UiEvent[]]> {
  switch (name) {
    case "draw_card": {
      const card = drawCard();
      return [renderCard(card), [{ type: "card", card: cardForUi(card) }]];
    }
    case "todays_card": {
      const { date, card } = cardOfToday();
      return [todaysCardText(date, card), [{ type: "card", card: cardForUi(card) }]];
    }
    case "open_card": {
      const card = getCard(String(input.id ?? ""));
      if (!card) return [`Nie ma karty o id '${String(input.id)}'. Sprawdź spis kart albo użyj search_deck.`, []];
      return [renderCard(card), [{ type: "card", card: cardForUi(card) }]];
    }
    case "search_deck": {
      const query = String(input.query ?? "");
      return [renderSearch(query, searchDeck(query), "open_card z jej id"), []];
    }
    case "pause":
      return [
        "Interfejs przygasł na chwilę. Teraz napisz jedno krótkie zdanie bez pytania: weź jedną, najżywszą rzecz " +
          "z tego, co człowiek powiedział, jego słowami, i zostań przy niej. Nie streszczaj całej wiadomości.",
        [{ type: "pause" }],
      ];
    case "tremble":
      return [
        "Złota nić przy twojej odpowiedzi drgnęła jak struna. Teraz przyjmij drżenie krótko, w czasie teraźniejszym, " +
          "razem z tym, co zostało zobaczone, bez pytania i bez zaproszenia.",
        [{ type: "tremble" }],
      ];
    case "save_tear": {
      const sentence = String(input.sentence ?? "").trim();
      const refusal = tear ? tearRefusal(sentence, tear) : "brak kontekstu rozmowy";
      if (refusal || !tear) return [tearRefusedText(refusal ?? ""), []];
      tear.tearsThisTurn += 1;
      const card = await currentCard(sessionId);
      if (!card) {
        return [
          "Aplikacja zapisała zdanie jako łzę. W tej rozmowie nie było karty, więc łza zostaje bez Ewangelii i afirmacji, " +
            "i tak jest dobrze: nie cytuj ich z pamięci i nie proponuj karty, żeby coś do niej dodać. Zapisu nie musisz " +
            "potwierdzać. Jeśli coś piszesz, to najwyżej jedno krótkie zdanie, które oddaje człowiekowi jego własne zdanie.",
          [{ type: "tear", ...tearForUi(sentence) }],
        ];
      }
      return [
        `Aplikacja zapisała zdanie i pokazała człowiekowi fragment Ewangelii i afirmację z karty ${card.title}. ` +
          "Nie powtarzaj ich i nie tłumacz karty, jej obrazu ani afirmacji. Zapisu nie musisz potwierdzać, a jeśli " +
          "potwierdzasz, to bez rodzaju („Zapisane.”), nie „zapisałam” ani „zapisałem”. Jeśli coś piszesz, to najwyżej jedno " +
          "krótkie zdanie, które oddaje człowiekowi jego własne zdanie. Możesz też nie dopisać nic.",
        [{ type: "tear", ...tearForUi(sentence, card) }],
      ];
    }
    default:
      return [`Nieznane narzędzie: ${name}`, []];
  }
}

/** Sends one message and yields the agent's turn. `counted` is how many messages came before it, up
 *  to the per-conversation limit, which is checked first. `onSent` is told once the agent has it. */
export async function* runTurn(
  sessionId: string,
  text: string,
  counted: Promise<number>,
  onSent: (earlier: number) => void = () => {},
): AsyncGenerator<UiEvent> {
  const api = anthropic().beta.sessions.events;
  // Stream first, then send: events emitted before the stream opens would arrive in one batch. It is
  // opened while the messages are still being counted, and closed again when nothing may be sent.
  const listening = new AbortController();
  const opening = api.stream(sessionId, { event_deltas: ["agent.message"] }, { signal: listening.signal });
  opening.catch(() => {}); // when the count fails first, that is the failure to tell of
  const earlier = await counted.catch((error) => {
    listening.abort();
    throw error;
  });
  if (earlier >= config.maxTurns()) {
    listening.abort();
    yield { type: "error", ended: true, message: "Ta rozmowa doszła do swojego końca. Możesz zacząć nową." };
    return;
  }

  const handled = new Set<string>();
  const tear: TearContext = { firstMessage: earlier === 0, tearsThisTurn: 0, personText: text };
  const stream = await opening;
  await api.send(sessionId, { events: [{ type: "user.message", content: [{ type: "text", text }] }] });
  onSent(earlier);

  for await (const raw of stream) {
    const ev = raw as unknown as RawEvent;
    switch (ev.type) {
      case "event_delta": {
        const piece = ev.delta?.content?.text;
        if (piece && ev.event_id) yield { type: "delta", id: ev.event_id, text: piece };
        break;
      }
      case "agent.message": {
        const body = (ev.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join("");
        yield { type: "message", id: ev.id, text: body };
        break;
      }
      case "agent.custom_tool_use": {
        if (handled.has(ev.id)) break;
        handled.add(ev.id);
        const [result, uiEvents] = await runTool(sessionId, ev.name ?? "", ev.input, tear);
        yield* uiEvents;
        await api.send(sessionId, {
          events: [{ type: "user.custom_tool_result", custom_tool_use_id: ev.id, content: [{ type: "text", text: result }] }],
        });
        break;
      }
      case "agent.tool_use":
      case "agent.mcp_tool_use":
        // The Witness has no built-in tools. If one ever asks for approval, nobody gave it: deny.
        if (ev.evaluated_permission === "ask") {
          await api.send(sessionId, { events: [{ type: "user.tool_confirmation", tool_use_id: ev.id, result: "deny" }] });
        }
        break;
      case "session.error":
        // The API may still be trying again by itself. When it gives up, the session goes idle or ends,
        // and the person is told then (idleEvent, session.status_terminated).
        console.error(`session error: ${ev.error?.type ?? "unknown"} (${ev.error?.retry_status?.type ?? "unknown"})`);
        break;
      case "session.status_idle": {
        const reason = ev.stop_reason?.type;
        if (reason === "requires_action") break; // waiting for a tool result we are sending
        yield idleEvent(reason);
        return;
      }
      case "session.status_terminated":
        yield { type: "error", ended: true, message: "Rozmowa się zakończyła. Możesz zacząć nową." };
        return;
    }
  }
}
