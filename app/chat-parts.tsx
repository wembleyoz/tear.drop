// How the pieces of a conversation look, shared by the chat and the pages of saved records.

import type { ReactNode } from "react";
import type { ChatItem } from "@/lib/chat-items";
import type { UiCard, UiTear } from "@/lib/deck";
import { asLines } from "@/lib/witness-lines";
import CardPlate from "./card-plate";
import Drop from "./drop";
import StringSound from "./string-sound";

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

/** A card as it comes to the person in a conversation: the author's template, a little smaller. */
export function Card({ card }: { card: UiCard }) {
  return <CardPlate card={card} compact />;
}

/** A tear. Children go below it, for what a page adds. */
export function Tear({ tear, children }: { tear: UiTear; children?: ReactNode }) {
  const speaker = tear.gospel_speaker && tear.gospel_speaker !== "Jezus" ? `, ${tear.gospel_speaker}` : "";
  return (
    <section className="tear">
      <Drop />
      <div className="sentence">{tear.sentence}</div>
      {tear.gospel_text && <div className="divider" aria-hidden="true" />}
      {tear.gospel_text && <div className="gospel">„{tear.gospel_text}”</div>}
      {tear.gospel_ref && <div className="ref">{tear.gospel_ref + speaker}</div>}
      {tear.affirmation && <div className="affirmation">{tear.affirmation}</div>}
      {children}
    </section>
  );
}

/** `sounding`: this reply answers the person's trembling, and its gold line sounds once. */
export function Item({ item, underTear, sounding }: { item: ChatItem; underTear?: ReactNode; sounding?: boolean }) {
  switch (item.kind) {
    case "person":
      return <div className="msg person"><span>{item.text}</span></div>;
    case "witness":
      return (
        <div className="msg witness">
          {richText(asLines(item.text))}
          {sounding && <StringSound />}
        </div>
      );
    case "card":
      return <Card card={item.card} />;
    case "tear":
      return <Tear tear={item.tear}>{underTear}</Tear>;
    case "error":
      return <div className="msg error">{item.text}</div>;
  }
}
