import type { Metadata } from "next";
import { Suspense } from "react";
import { cardNames } from "@/lib/deck";
import { ESSENCE } from "@/lib/site";
import Chat from "../chat";
import Drop from "../drop";
import TodaysCard from "../todays-card";

export const metadata: Metadata = {
  title: "Rozmowa ze Świadkiem",
  description: "Porozmawiaj przy karcie Teardrop. Świadek nie mówi, kim jesteś. Pomaga ci to zobaczyć.",
  alternates: { canonical: "/rozmowa" },
};

export default function ConversationPage() {
  return (
    <Chat
      cardTitles={cardNames}
      welcome={
        <section className="welcome">
          <Drop />
          <p className="essence">{ESSENCE}</p>
          <div className="divider" aria-hidden="true" />
          <Suspense fallback={null}>
            <TodaysCard />
          </Suspense>
          <p>Z czym przychodzisz?</p>
        </section>
      }
    />
  );
}
