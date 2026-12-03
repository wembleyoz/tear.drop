"use client";

// Chat with the Teardrop Witness. The server holds the API key and answers the agent's tools;
// this component only sends the person's words and renders what comes back.

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import type { UiCard, UiTear } from "@/lib/deck";
import type { UiEvent } from "@/lib/witness";

type Item =
  | { kind: "person"; text: string }
  | { kind: "witness"; id: string; text: string; final: boolean }
  | { kind: "card"; card: UiCard }
  | { kind: "tear"; tear: UiTear }
  | { kind: "error"; text: string };

const PAUSE_MS = 6000;
const TOKEN_KEY = "teardrop-session";

/** The agent may use **bold** and *italic*. Render just those, as React nodes, never as HTML. */
function richText(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(/\*\*(.+?)\*\*|\*(.+?)\*/g)) {
    out.push(text.slice(last, m.index));
    out.push(m[1] !== undefined ? <strong key={m.index}>{m[1]}</strong> : <em key={m.index}>{m[2]}</em>);
    last = m.index! + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}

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

// Tears stay on this device only: they are the person's most private sentences.
function keepTear(tear: UiTear) {
  const tears = JSON.parse(localStorage.getItem("teardrop-tears") ?? "[]");
  tears.push({ ...tear, at: new Date().toISOString() });
  localStorage.setItem("teardrop-tears", JSON.stringify(tears));
}

function Card({ card }: { card: UiCard }) {
  return (
    <figure className="card" data-group={card.group.toLowerCase()}>
      <div className="letter">{card.letter}</div>
      <div className="title">{card.title}</div>
      <div className="group">{`${card.group} · ${card.group_pl} · ${card.letter_name}`}</div>
      {card.motto && <div className="motto">{card.motto}</div>}
      {card.symbol && <div className="symbol">{card.symbol}</div>}
    </figure>
  );
}

function Tear({ tear }: { tear: UiTear }) {
  const speaker = tear.gospel_speaker && tear.gospel_speaker !== "Jezus" ? `, ${tear.gospel_speaker}` : "";
  return (
    <section className="tear">
      <div className="drop" aria-hidden="true">💧</div>
      <div className="sentence">{tear.sentence}</div>
      {tear.gospel_text && <div className="gospel">„{tear.gospel_text}”</div>}
      {tear.gospel_ref && <div className="ref">{tear.gospel_ref + speaker}</div>}
      {tear.affirmation && <div className="affirmation">{tear.affirmation}</div>}
    </section>
  );
}

export default function Chat({ welcome }: { welcome: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [paused, setPaused] = useState(false);
  const scroller = useRef<HTMLElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [items, busy]);

  useEffect(() => {
    if (!paused) return;
    const t = setTimeout(() => {
      setPaused(false);
      field.current?.focus();
    }, PAUSE_MS);
    return () => clearTimeout(t);
  }, [paused]);

  const add = (item: Item) => setItems((list) => [...list, item]);

  const writeWitness = (id: string, text: string, final: boolean) =>
    setItems((list) => {
      const at = list.findIndex((i) => i.kind === "witness" && i.id === id);
      if (at < 0) return [...list, { kind: "witness", id, text, final }];
      const prev = list[at] as Extract<Item, { kind: "witness" }>;
      const next = [...list];
      next[at] = { kind: "witness", id, text: final ? text : prev.text + text, final };
      return next;
    });

  async function session(): Promise<string> {
    const saved = sessionStorage.getItem(TOKEN_KEY);
    if (saved) return saved;
    const res = await fetch("/api/session", { method: "POST" });
    if (!res.ok) throw new Error(await errorMessage(res));
    const { token } = await res.json();
    sessionStorage.setItem(TOKEN_KEY, token);
    return token;
  }

  async function send(text: string) {
    setBusy(true);
    add({ kind: "person", text });
    try {
      const token = await session();
      const res = await fetch("/api/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, text }),
      });
      if (res.status === 401) sessionStorage.removeItem(TOKEN_KEY);
      if (!res.ok) throw new Error(await errorMessage(res));

      for await (const ev of readEvents(res)) {
        if (ev.type === "delta") writeWitness(ev.id, ev.text, false);
        else if (ev.type === "message") writeWitness(ev.id, ev.text, true);
        else if (ev.type === "card") add({ kind: "card", card: ev.card });
        else if (ev.type === "pause") setPaused(true);
        else if (ev.type === "tear") {
          const tear: UiTear = { ...ev };
          delete (tear as Partial<typeof ev>).type;
          keepTear(tear);
          add({ kind: "tear", tear });
        } else if (ev.type === "error") {
          add({ kind: "error", text: ev.message });
          if (ev.ended) sessionStorage.removeItem(TOKEN_KEY);
        }
      }
    } catch (error) {
      add({ kind: "error", text: (error as Error).message || "Coś poszło nie tak." });
    } finally {
      setBusy(false);
      field.current?.focus();
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    void send(text);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      e.currentTarget.form?.requestSubmit();
    }
  }

  const last = items[items.length - 1];
  const waiting = busy && !(last?.kind === "witness" && !last.final);

  return (
    <div className="chat">
      <main ref={scroller} aria-live="polite">
        {items.length === 0 && welcome}
        {items.map((item, i) => {
          switch (item.kind) {
            case "person":
              return <div key={i} className="msg person"><span>{item.text}</span></div>;
            case "witness":
              return <div key={item.id} className="msg witness">{richText(item.text)}</div>;
            case "card":
              return <Card key={i} card={item.card} />;
            case "tear":
              return <Tear key={i} tear={item.tear} />;
            case "error":
              return <div key={i} className="msg error">{item.text}</div>;
          }
        })}
        {waiting && <div className="msg witness pending" aria-label="Świadek pisze" />}
      </main>

      <div className={`veil${paused ? " on" : ""}`} aria-hidden="true" />

      <form className={`composer${paused ? " resting" : ""}`} onSubmit={submit} autoComplete="off">
        <label htmlFor="input" className="sr-only">Twoja wiadomość</label>
        <textarea
          id="input"
          ref={field}
          rows={1}
          value={input}
          placeholder="Napisz, z czym przychodzisz…"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          autoFocus
        />
        <button type="submit" aria-label="Wyślij" disabled={busy || !input.trim()}>→</button>
      </form>
    </div>
  );
}
