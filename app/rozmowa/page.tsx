import type { Metadata } from "next";
import { cardNames } from "@/lib/deck";
import { ESSENCE } from "@/lib/site";
import Chat from "../chat";
import Drop from "../drop";

export const metadata: Metadata = {
  title: "Rozmowa ze Świadkiem",
  description: "Porozmawiaj przy karcie Teardrop. Świadek nie mówi, kim jesteś. Pomaga ci to zobaczyć.",
  alternates: { canonical: "/rozmowa" },
};

// No card of the day here: on a phone it took half the screen and drew the eye away from the first
// message. The day's card lives on /karta-dnia, and the Witness still brings it when someone asks for it.
export default function ConversationPage() {
  return (
    <Chat
      cardTitles={cardNames}
      welcome={
        <section className="welcome">
          <Drop />
          <p className="essence">{ESSENCE}</p>
          <div className="divider" aria-hidden="true" />
          <p className="ask">Z czym przychodzisz?</p>
          {/* Typing on a phone is hard for many, especially older people; the keyboard's microphone
              is there but few know. Shown on touch screens only. */}
          <p className="voice-hint">Możesz pisać albo mówić: stuknij mikrofon na klawiaturze.</p>
        </section>
      }
    />
  );
}
