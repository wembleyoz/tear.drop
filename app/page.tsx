import Link from "next/link";
import { drawableCards } from "@/lib/deck";
import Chat from "./chat";
import Drop from "./drop";

const cardTitles = Object.fromEntries(drawableCards.map((c) => [c.id, c.title]));

export default function Home() {
  return (
    <Chat
      cardTitles={cardTitles}
      welcome={
        <section className="welcome">
          <Drop />
          <p className="essence">Łza, która nie płynie z bólu, a z rozpoznania prawdy.</p>
          <div className="divider" aria-hidden="true" />
          <p>Każda karta jest lustrem. Każde słowo — spotkaniem.</p>
          <p>Z czym przychodzisz?</p>
          <div className="divider short" aria-hidden="true" />
          <p className="honest">
            <Link href="/lzy">Twoje łzy</Link> · <Link href="/dni">Karty dni</Link>
          </p>
        </section>
      }
    />
  );
}
