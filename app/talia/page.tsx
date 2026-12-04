import type { Metadata } from "next";
import Link from "next/link";
import { deckForUi } from "@/lib/deck";
import Deck from "./deck";

export const metadata: Metadata = {
  title: "Talia",
  description:
    "Wszystkie 74 karty Teardrop, kontemplacyjnej talii zakorzenionej w mistyce chrześcijańskiej: Litery, Korzenie, " +
    "Nurt, Pustka, Światło i Archetypy. Każda karta jest lustrem.",
  alternates: { canonical: "/talia" },
};

// The whole deck to look through, as the person sees a card: letter, name and motto. What the
// Witness reads (description, light, shadow) stays with the Witness. Built once, at build time;
// the person's tears are laid on it in the browser (deck.tsx).

export default function DeckPage() {
  const deck = deckForUi();
  const count = deck.reduce((n, g) => n + g.cards.length, 0);
  return (
    <main className="page">
      <h1>Talia</h1>
      <div className="divider short" aria-hidden="true" />
      <p className="lead">
        {count} kart Teardrop. Tu można je obejrzeć. W rozmowie kartę losuje aplikacja, nie ty, bo to karta ma
        przyjść do ciebie.
      </p>
      <Deck groups={deck} />
      <p className="lead">
        <Link href="/rozmowa">Wróć do rozmowy</Link>
      </p>
    </main>
  );
}
