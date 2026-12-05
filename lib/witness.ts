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
import { removedCounts } from "./removals";
import type { SessionsApi } from "./session-removal";
import type { SessionReader } from "./session-state";

/** What the browser receives, one JSON object per Server-Sent Event. */
export type UiEvent =
  | { type: "delta"; id: string; text: string } // text still being written (preview, may be partial)
  | { type: "message"; id: string; text: string } // final text of that message, replaces the preview
  | { type: "card"; card: UiCard }
  | { type: "pause" }
  | ({ type: "tear"; /** Kept on the person's account, so the browser need not keep it. */ saved?: boolean } & UiTear)
  | { type: "error"; message: string; ended?: boolean }
  | { type: "done" };

export class LimitError extends Error {}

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
  error?: { message?: string };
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

const countRecentSessions = (since: Date, cap: number) =>
  countUpTo(
    anthropic().beta.sessions.list({
      agent_id: config.agentId(),
      "created_at[gte]": since.toISOString(),
      include_archived: true,
      limit: 100,
    }),
    cap,
  );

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

/** Starts a conversation, unless the hourly or daily cap of new conversations is reached.
 *  Counting asks the API itself, so the caps hold across every server instance. Sessions deleted
 *  since are no longer listed there and are added from the database, when there is one. */
export async function createSession(): Promise<string> {
  const now = Date.now();
  const hourAgo = new Date(now - 3600_000);
  const dayAgo = new Date(now - 86_400_000);
  const perHour = config.sessionsPerHour();
  const perDay = config.sessionsPerDay();
  const deleted = await removedCounts(hourAgo, dayAgo);
  const full = async (since: Date, cap: number, gone: number) =>
    gone >= cap || (await countRecentSessions(since, cap - gone)) >= cap - gone;
  if ((await full(hourAgo, perHour, deleted.hour)) || (await full(dayAgo, perDay, deleted.day))) {
    throw new LimitError("Świadek ma teraz zbyt wiele rozmów. Spróbuj ponownie za jakiś czas.");
  }
  const session = await anthropic().beta.sessions.create({
    agent: config.agentId(),
    environment_id: config.environmentId(),
    title: "Teardrop",
    budget: { type: "limit", max_list_cost: { amount: String(config.sessionBudgetCents()), currency: "USD" } },
  });
  return session.id;
}

const countUserMessages = (sessionId: string, cap: number) =>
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

/** Starts the note the app sends the agent when the person keeps a tear with the button. The prompt
 *  tells the Witness that a message starting so comes from the app, not from the person. */
export const APP_NOTE = "[Aplikacja]";

/** What the agent hears when the person kept their own sentence as a tear. */
export function keptTearNote(sentence: string, cardTitle?: string): string {
  const texts = cardTitle
    ? `Aplikacja pokazała przy nim fragment Ewangelii i afirmację z karty ${cardTitle}. Nie powtarzaj ich i nie tłumacz karty. `
    : "W tej rozmowie nie było karty, więc łza zostaje bez Ewangelii i afirmacji, i tak jest dobrze. ";
  return (
    `${APP_NOTE} Człowiek sam zachował swoje zdanie jako łzę przyciskiem w aplikacji: „${sentence}”. ${texts}` +
    "To nie jest wiadomość od człowieka. Nie wywołuj save_tear: łza jest już zapisana. Jeśli coś piszesz, to najwyżej " +
    "jedno krótkie zdanie bez pytania, które oddaje człowiekowi jego własne zdanie. Możesz też nie dopisać nic."
  );
}

/** Whether the person wrote exactly this message in the session, and it is not a tear yet. */
async function keepable(sessionId: string, sentence: string): Promise<boolean> {
  let written = false;
  const events = anthropic().beta.sessions.events.list(sessionId, { types: ["user.message", "agent.custom_tool_use"], limit: 100 });
  for await (const raw of events) {
    const ev = raw as unknown as RawEvent;
    if (ev.type === "agent.custom_tool_use") {
      if (ev.name === "save_tear" && String(ev.input?.sentence ?? "").trim() === sentence) return false;
      continue;
    }
    const text = (ev.content ?? []).map((b) => b.text ?? "").join("").trim();
    if (text.startsWith(APP_NOTE)) {
      if (text.includes(`„${sentence}”`)) return false;
    } else if (text === sentence) written = true;
  }
  return written;
}

/** The person keeps one of their own messages as a tear, without the Witness asking. The tear comes
 *  first, then the agent hears of it and may answer, in one turn. False when it cannot be kept. */
export async function keepTear(sessionId: string, sentence: string): Promise<AsyncGenerator<UiEvent> | null> {
  if (!(await keepable(sessionId, sentence))) return null;
  const card = await currentCard(sessionId);
  return (async function* () {
    yield { type: "tear", ...tearForUi(sentence, card) } as UiEvent;
    yield* runTurn(sessionId, keptTearNote(sentence, card?.title), { tearKept: true });
  })();
}

/** Answers one custom tool call: text for the agent, events for the browser. */
async function runTool(
  sessionId: string,
  name: string,
  input: Record<string, unknown> = {},
  tearKept = false,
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
    case "save_tear": {
      if (tearKept) return ["Łza jest już zapisana. Nie zapisuj jej drugi raz.", []];
      const sentence = String(input.sentence ?? "").trim();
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

/** Sends one message and yields the agent's turn. Checks the per-conversation limits first.
 *  `tearKept`: the message is the app's note of a tear the person kept, so none is saved again. */
export async function* runTurn(sessionId: string, text: string, { tearKept = false } = {}): AsyncGenerator<UiEvent> {
  const maxTurns = config.maxTurns();
  if ((await countUserMessages(sessionId, maxTurns)) >= maxTurns) {
    yield { type: "error", ended: true, message: "Ta rozmowa doszła do swojego końca. Możesz zacząć nową." };
    return;
  }

  const api = anthropic().beta.sessions.events;
  const handled = new Set<string>();
  // Stream first, then send: events emitted before the stream opens would arrive in one batch.
  const stream = await api.stream(sessionId, { event_deltas: ["agent.message"] });
  await api.send(sessionId, { events: [{ type: "user.message", content: [{ type: "text", text }] }] });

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
        const [result, uiEvents] = await runTool(sessionId, ev.name ?? "", ev.input, tearKept);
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
        yield { type: "error", message: ev.error?.message ?? "Błąd sesji." };
        break;
      case "session.status_idle": {
        const reason = ev.stop_reason?.type;
        if (reason === "requires_action") break; // waiting for a tool result we are sending
        if (reason === "budget_reached") {
          yield { type: "error", ended: true, message: "Ta rozmowa doszła do swojego końca. Możesz zacząć nową." };
        } else {
          yield { type: "done" };
        }
        return;
      }
      case "session.status_terminated":
        yield { type: "error", ended: true, message: "Rozmowa się zakończyła. Możesz zacząć nową." };
        return;
    }
  }
}
