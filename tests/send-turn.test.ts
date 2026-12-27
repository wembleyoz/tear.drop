// One message on its way to the Witness, against an invented server: no test reaches the real one.

import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { openAhead, sendTurn } from "../app/send-turn";
import type { Turn } from "../app/use-conversation";
import type { ChatItem } from "../lib/chat-items";
import { TERMS_VERSION } from "../lib/consent";
import type { UiEvent } from "../lib/witness";

const TOKEN = "teardrop-session";
const TEARS = "teardrop-tears";
const TEAR = { sentence: "Zdanie próbne.", card_id: "x", card_title: "X" } as const;
const IN_BOX = "Połączenie się urwało. Twoje słowa są w polu, spróbuj za chwilę.";
const NOT_SENT = "Połączenie się urwało. Spróbuj wysłać wiadomość jeszcze raz.";
const CUT_OFF = "Odpowiedź się urwała. Możesz pisać dalej.";

function area() {
  const kept = new Map<string, string>();
  const it = {
    kept,
    refuses: false,
    getItem: (key: string) => kept.get(key) ?? null,
    setItem(key: string, value: string) {
      if (it.refuses) throw new Error("denied");
      kept.set(key, value);
    },
    removeItem: (key: string) => void kept.delete(key),
  };
  return it;
}

type Answer = (init: RequestInit) => Response | Promise<Response>;

let session: ReturnType<typeof area>;
let local: ReturnType<typeof area>;
/** Every request but the counts, in order. */
let asked: { path: string; body: Record<string, unknown> }[];
let steps: string[];
let scriptTagsRemoved: number;
let server: { session: Answer; turn: Answer };

const realFetch = globalThis.fetch;

beforeEach(() => {
  session = area();
  local = area();
  asked = [];
  steps = [];
  scriptTagsRemoved = 0;
  server = {
    session: () => Response.json({ token: "new-token" }),
    turn: () => stream([says("a", "Jestem."), { type: "done" }]),
  };
  Object.assign(globalThis, {
    sessionStorage: session,
    localStorage: local,
    location: { search: "" },
    document: { querySelector: () => ({ remove: () => void scriptTagsRemoved++ }) },
    fetch: async (path: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      if (path === "/api/step") {
        steps.push(body.step);
        return new Response(null, { status: 204 });
      }
      asked.push({ path, body });
      if (path === "/api/session") return server.session(init);
      if (path === "/api/turn") return server.turn(init);
      throw new Error(`unexpected request: ${path}`);
    },
  });
  mock.timers.enable({ apis: ["setTimeout"] });
});

afterEach(() => {
  mock.timers.reset();
  globalThis.fetch = realFetch;
});

const says = (id: string, text: string): UiEvent => ({ type: "message", id, text });
const bytes = (events: UiEvent[]) =>
  new TextEncoder().encode(events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(""));

/** A whole answer at once, or cut into pieces of so many bytes. */
function stream(events: UiEvent[], headers: Record<string, string> = {}, piece = Infinity) {
  const all = bytes(events);
  return new Response(
    new ReadableStream({
      start(controller) {
        for (let at = 0; at < all.length; at += piece) controller.enqueue(all.slice(at, at + piece));
        controller.close();
      },
    }),
    { headers },
  );
}

/** An answer the test writes as it goes. Like a real one, it breaks when the request is given up. */
function liveStream(headers: Record<string, string> = {}) {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({ start: (c) => void (controller = c) });
  return {
    answer: ((init) => {
      init.signal!.addEventListener("abort", () => controller.error(new Error("aborted")));
      return new Response(body, { headers });
    }) as Answer,
    write: (...events: UiEvent[]) => controller.enqueue(bytes(events)),
    break: () => controller.error(new Error("network")),
  };
}

/** Lets everything that waits on nothing but promises go on. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

/** The chat around the turn, as far as the turn can see it. */
function chat({ box = "", hadTear = false } = {}) {
  const it = {
    items: [] as ChatItem[],
    box,
    current: true,
    saved: false,
    slow: [] as boolean[],
    sounded: [] as string[],
    pauses: 0,
    errors: () => it.items.flatMap((item) => (item.kind === "error" ? [item.text] : [])),
    kinds: () => it.items.map((item) => item.kind),
    send: (text = "Dzień dobry") =>
      sendTurn(text, turn, {
        hadTear,
        slow: (slow) => void it.slow.push(slow),
        sound: (id) => void it.sounded.push(id),
        pause: () => void it.pauses++,
        boxIsEmpty: () => !it.box.trim(),
        putBack: (words) => void (it.box = words),
      }),
  };
  const change = (next: ChatItem[]) => {
    if (it.current) it.items = next;
  };
  const turn: Turn = {
    current: () => it.current,
    add: (item) => change([...it.items, item]),
    takeBack: (item) => change(it.items.filter((other) => other !== item)),
    writeWitness: (id, text, final) => {
      const before = it.items.find((item) => item.kind === "witness" && item.id === id);
      const whole = final || before?.kind !== "witness" ? text : before.text + text;
      const written: ChatItem = { kind: "witness", id, text: whole, final };
      change(before ? it.items.map((item) => (item === before ? written : item)) : [...it.items, written]);
    },
    setSaved: (value) => {
      if (it.current) it.saved = value;
    },
  };
  return it;
}

test("the first message starts a conversation, and the answer comes back whole", async () => {
  server.turn = () =>
    stream(
      [{ type: "delta", id: "a", text: "Źdź" }, { type: "delta", id: "a", text: "bło" }, says("a", "Źdźbło ciszy."), { type: "done" }],
      {},
      1, // each byte by itself: events and Polish letters are cut in the middle
    );
  const c = chat();
  await c.send();
  assert.deepEqual(asked.map((a) => a.path), ["/api/session", "/api/turn"]);
  assert.deepEqual(asked[0].body, { terms: TERMS_VERSION, early: false });
  assert.deepEqual(asked[1].body, { token: "new-token", text: "Dzień dobry" });
  assert.equal(session.kept.get(TOKEN), "new-token");
  assert.deepEqual(c.items, [
    { kind: "person", text: "Dzień dobry" },
    { kind: "witness", id: "a", text: "Źdźbło ciszy.", final: true },
  ]);
  assert.deepEqual(steps, ["first-message", "first-reply"]);
  assert.equal(c.slow.at(-1), false);
});

test("the next message goes on in the same conversation, and is not counted as the first", async () => {
  session.kept.set(TOKEN, "old-token");
  await chat().send();
  assert.deepEqual(asked, [{ path: "/api/turn", body: { token: "old-token", text: "Dzień dobry" } }]);
  assert.deepEqual(steps, []);
});

test("the campaign goes with the message, for the daily count", async () => {
  const campaign = { source: "google", campaign: "proba" };
  session.kept.set("teardrop:campaign", JSON.stringify(campaign));
  await chat().send();
  assert.deepEqual(asked[1].body.campaign, campaign);
});

test("a refused start says the server's own words and gives the message back", async () => {
  server.session = () => Response.json({ error: "Za dużo rozmów." }, { status: 429 });
  const c = chat();
  await c.send();
  assert.deepEqual(asked.map((a) => a.path), ["/api/session"]);
  assert.deepEqual(c.items, [{ kind: "error", text: "Za dużo rozmów." }]);
  assert.equal(c.box, "Dzień dobry");
  assert.deepEqual(steps, ["first-message", "chat-error"]);
});

test("a start that fails on the way lets the bot check load again", async () => {
  server.session = () => Promise.reject(new TypeError("Failed to fetch"));
  const c = chat();
  await c.send();
  assert.equal(scriptTagsRemoved, 1);
  assert.deepEqual(c.items, [{ kind: "error", text: IN_BOX }]);
  assert.equal(c.box, "Dzień dobry");
});

test("words written meanwhile are not replaced by the ones that were not sent", async () => {
  session.kept.set(TOKEN, "t");
  const c = chat();
  // Written after the message was sent: the box is looked at only when the sending fails.
  server.turn = () => {
    c.box = "coś nowego";
    return Promise.reject(new TypeError("Failed to fetch"));
  };
  await c.send();
  assert.equal(c.box, "coś nowego");
  assert.deepEqual(c.items, [{ kind: "person", text: "Dzień dobry" }, { kind: "error", text: NOT_SENT }]);
});

test("a conversation the server no longer knows is forgotten", async () => {
  session.kept.set(TOKEN, "t");
  server.turn = () => Response.json({ error: "Nieznana rozmowa. Zacznij nową." }, { status: 401 });
  const c = chat();
  await c.send();
  assert.equal(session.kept.has(TOKEN), false);
  assert.deepEqual(c.errors(), ["Nieznana rozmowa. Zacznij nową."]);
  assert.equal(c.box, "Dzień dobry");
});

test("a refusal without readable words gets the general ones", async () => {
  session.kept.set(TOKEN, "t");
  server.turn = () => new Response("<html>", { status: 502 });
  const c = chat();
  await c.send();
  assert.deepEqual(c.errors(), ["Coś poszło nie tak."]);
});

test("an answer cut off keeps what came, and the message is not given back", async () => {
  server.turn = () => stream([{ type: "delta", id: "a", text: "Jest" }]);
  const c = chat();
  await c.send();
  assert.deepEqual(c.kinds(), ["person", "witness", "error"]);
  assert.deepEqual(c.errors(), [CUT_OFF]);
  assert.equal(c.box, "");
});

test("what breaks after the end of the turn takes nothing and says nothing", async () => {
  const live = liveStream();
  server.turn = live.answer;
  const c = chat();
  const sending = c.send();
  await settle();
  live.write(says("a", "Jestem."), { type: "done" });
  await settle();
  live.break();
  await sending;
  assert.deepEqual(c.kinds(), ["person", "witness"]);
  assert.equal(steps.includes("chat-error"), false);
});

test("an error the Witness's side names is shown, and an ended conversation is forgotten", async () => {
  for (const ended of [false, true]) {
    session.kept.set(TOKEN, "t");
    server.turn = () => stream([{ type: "error", message: "Koniec.", ended }]);
    const c = chat();
    await c.send();
    assert.deepEqual(c.errors(), ["Koniec."]);
    assert.equal(session.kept.has(TOKEN), !ended);
  }
});

test("trembling sounds by the reply already written, or else by the next one", async () => {
  const after = chat();
  server.turn = () => stream([says("a", "Raz."), { type: "tremble" }, says("b", "Dwa."), { type: "done" }]);
  await after.send();
  assert.deepEqual(after.sounded, ["a"]);

  const before = chat();
  server.turn = () => stream([{ type: "tremble" }, says("c", "Raz."), says("d", "Dwa."), { type: "done" }]);
  await before.send();
  assert.deepEqual(before.sounded, ["c"]);
});

test("a card and a pause reach the chat", async () => {
  const card = { id: "x" } as unknown as Extract<UiEvent, { type: "card" }>["card"];
  server.turn = () => stream([{ type: "card", card }, { type: "pause" }, { type: "done" }]);
  const c = chat();
  await c.send();
  assert.deepEqual(c.items[1], { kind: "card", card });
  assert.equal(c.pauses, 1);
});

test("a tear the account did not take stays in this browser", async () => {
  server.turn = () => stream([{ type: "tear", ...TEAR }, { type: "done" }]);
  const c = chat();
  await c.send();
  const [kept] = JSON.parse(local.kept.get(TEARS)!);
  assert.equal(kept.sentence, TEAR.sentence);
  assert.deepEqual(c.items[1], { kind: "tear", tear: TEAR });
  assert.equal(steps.filter((s) => s === "first-tear").length, 1);
});

test("a tear on the account is not kept twice", async () => {
  server.turn = () => stream([{ type: "tear", saved: true, ...TEAR }, { type: "done" }]);
  await chat().send();
  assert.equal(local.kept.has(TEARS), false);
});

test("a tear the browser refuses to keep is shown, and the person is told", async () => {
  local.refuses = true;
  server.turn = () => stream([{ type: "tear", ...TEAR }, { type: "done" }]);
  const c = chat();
  await c.send();
  assert.deepEqual(c.kinds(), ["person", "tear", "error"]);
  assert.deepEqual(c.errors(), ["Ta przeglądarka nie pozwala zapisać łzy. Zniknie po zamknięciu strony."]);
});

test("only the first tear of a conversation is counted", async () => {
  server.turn = () => stream([{ type: "tear", ...TEAR }, { type: "tear", ...TEAR }, { type: "done" }]);
  await chat().send();
  await chat({ hadTear: true }).send();
  assert.equal(steps.filter((s) => s === "first-tear").length, 1);
});

test("a saved conversation is marked, even when its answer is cut off", async () => {
  server.turn = () => stream([], { "X-Teardrop-Saved": "1", "X-Teardrop-Conversation": "c1" });
  const c = chat();
  await c.send();
  assert.equal(c.saved, true);
  assert.equal(session.kept.get("teardrop-conversation-id"), "c1");
  assert.deepEqual(c.errors(), [CUT_OFF]);
});

test("after 30 seconds of silence the wait is named, and any sign ends it", async () => {
  session.kept.set(TOKEN, "t");
  const live = liveStream();
  server.turn = live.answer;
  const c = chat();
  const sending = c.send();
  await settle();
  mock.timers.tick(29_999);
  assert.equal(c.slow.includes(true), false);
  mock.timers.tick(1);
  assert.equal(c.slow.at(-1), true);
  live.write({ type: "delta", id: "a", text: "Je" });
  await settle();
  assert.equal(c.slow.at(-1), false);
  // The silence is measured from the last sign, not from the start.
  mock.timers.tick(89_999);
  await settle();
  assert.deepEqual(c.errors(), []);
  mock.timers.tick(1);
  await sending;
  assert.deepEqual(c.errors(), [CUT_OFF]);
  assert.equal(c.slow.at(-1), false);
});

test("a start that never answers is given up after 90 seconds, even one that cannot be aborted", async () => {
  server.session = () => new Promise(() => {});
  const c = chat();
  const sending = c.send();
  await settle();
  mock.timers.tick(90_000);
  await sending;
  assert.deepEqual(c.items, [{ kind: "error", text: IN_BOX }]);
  assert.equal(c.box, "Dzień dobry");
  assert.equal(scriptTagsRemoved, 1);
});

test("a late answer to an abandoned conversation leaves the new one alone, but its tear is kept", async () => {
  const live = liveStream({ "X-Teardrop-Saved": "1", "X-Teardrop-Conversation": "old" });
  const c = chat();
  server.session = () => {
    c.current = false; // a new conversation has begun
    c.items = [];
    return Response.json({ token: "old-token" });
  };
  server.turn = live.answer;
  const sending = c.send();
  await settle();
  live.write(says("a", "Raz."), { type: "tremble" }, { type: "pause" }, { type: "tear", ...TEAR }, { type: "done" });
  await settle();
  live.break();
  await sending;
  assert.deepEqual(c.items, []);
  assert.equal(c.saved, false);
  assert.deepEqual(c.sounded, []);
  assert.equal(c.pauses, 0);
  assert.equal(session.kept.has(TOKEN), false);
  assert.equal(session.kept.has("teardrop-conversation-id"), false);
  assert.equal(JSON.parse(local.kept.get(TEARS)!).length, 1);
});

test("a message that fails after a new conversation has begun does not come back to its box", async () => {
  session.kept.set(TOKEN, "t");
  const c = chat();
  server.turn = () => {
    c.current = false;
    return Promise.reject(new TypeError("Failed to fetch"));
  };
  await c.send();
  assert.equal(c.box, "");
});

// A conversation opened ahead, while the person is still writing.

const agree = () => local.kept.set("teardrop-conversation-terms", JSON.stringify({ version: TERMS_VERSION }));
const paths = () => asked.map((a) => a.path);

test("writing opens a conversation once, and the first message takes it", async () => {
  agree();
  openAhead();
  openAhead();
  await settle();
  assert.deepEqual(paths(), ["/api/session"]);
  assert.deepEqual({ ...asked[0].body }, { terms: TERMS_VERSION, early: true });
  assert.equal(session.kept.size, 0); // nothing new is kept in the browser
  assert.deepEqual(steps, []); // nothing has been said yet

  await chat().send();
  assert.deepEqual(paths(), ["/api/session", "/api/turn"]);
  assert.equal(asked[1].body.token, "new-token");
  assert.equal(session.kept.get(TOKEN), "new-token");
  assert.deepEqual(steps, ["first-message", "first-reply"]);
});

test("the conversation opened ahead is used by one message only", async () => {
  agree();
  openAhead();
  await chat().send();
  session.kept.clear(); // "Nowa rozmowa"
  server.session = () => Response.json({ token: "second" });
  await chat().send();
  assert.deepEqual(paths(), ["/api/session", "/api/turn", "/api/session", "/api/turn"]);
  assert.equal(asked[3].body.token, "second");
});

test("a message sent before the conversation has come waits for that one", async () => {
  agree();
  let come!: (response: Response) => void;
  server.session = () => new Promise((resolve) => (come = resolve));
  openAhead();
  const sending = chat().send();
  await settle();
  come(Response.json({ token: "early" }));
  await sending;
  assert.deepEqual(paths(), ["/api/session", "/api/turn"]);
  assert.equal(asked[1].body.token, "early");
});

test("one that could not be opened ahead is started by the message, and nobody is told", async () => {
  agree();
  server.session = () => Response.json({ error: "Za dużo rozmów." }, { status: 429 });
  openAhead();
  await settle();
  openAhead(); // not asked again at every letter
  await settle();
  assert.deepEqual(paths(), ["/api/session"]);
  server.session = () => Response.json({ token: "own" });
  const c = chat();
  await c.send();
  assert.deepEqual(asked.map((a) => a.body.early), [true, false, undefined]);
  assert.deepEqual(c.kinds(), ["person", "witness"]);
});

test("one opened long ago is left alone", async (t) => {
  agree();
  const start = Date.now();
  openAhead();
  await settle();
  t.mock.method(Date, "now", () => start + 31 * 60_000);
  server.session = () => Response.json({ token: "fresh" });
  await chat().send();
  assert.equal(asked.at(-1)!.body.token, "fresh");
});

test("nothing is opened ahead without the consent, or when a conversation is already there", async () => {
  openAhead();
  local.kept.set("teardrop-conversation-terms", JSON.stringify({ version: "older" }));
  openAhead();
  agree();
  session.kept.set(TOKEN, "t");
  openAhead();
  await settle();
  assert.deepEqual(asked, []);
});

test("waiting for one opened ahead ends after 90 seconds, like any other", async () => {
  agree();
  server.session = () => new Promise(() => {});
  openAhead();
  const c = chat();
  const sending = c.send();
  await settle();
  mock.timers.tick(90_000);
  await sending;
  assert.deepEqual(c.items, [{ kind: "error", text: IN_BOX }]);
  assert.deepEqual(paths(), ["/api/session"]);
});
