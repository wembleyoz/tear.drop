import type { Metadata } from "next";
import Link from "next/link";
import { drawableCards } from "@/lib/deck";
import { ESSENCE } from "@/lib/site";
import Chat from "../chat";
import Drop from "../drop";

export const metadata: Metadata = {
  title: "Rozmowa ze Świadkiem",
  description: "Porozmawiaj przy karcie Teardrop. Świadek nie mówi, kim jesteś. Pomaga ci to zobaczyć.",
  alternates: { canonical: "/rozmowa" },
};

const cardTitles = Object.fromEntries(drawableCards.map((c) => [c.id, c.title]));

export default function ConversationPage() {
  return (
    <Chat
      cardTitles={cardTitles}
      welcome={
        <section className="welcome">
          <Drop />
          <p className="essence">{ESSENCE}</p>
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
