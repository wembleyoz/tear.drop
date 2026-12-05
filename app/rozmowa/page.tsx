import type { Metadata } from "next";
import { Suspense } from "react";
import { drawableCards } from "@/lib/deck";
import { ESSENCE } from "@/lib/site";
import Chat from "../chat";
import Drop from "../drop";
import TodaysCard from "./todays-card";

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
          <Suspense fallback={null}>
            <TodaysCard />
          </Suspense>
          <p>Każda karta jest lustrem. Każde słowo{"\u00a0"}— spotkaniem.</p>
          <p>Z czym przychodzisz?</p>
        </section>
      }
    />
  );
}
