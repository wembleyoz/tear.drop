import type { Metadata } from "next";
import Link from "next/link";
import { deckForUi } from "@/lib/deck";

export const metadata: Metadata = { title: "Talia · Teardrop", robots: { index: false } };

// The whole deck to look through, as the person sees a card: letter, name and motto. What the
// Witness reads (description, light, shadow) stays with the Witness. Built once, at build time.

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
      {deck.map((group) => (
        <section key={group.id} className="deck-group" aria-labelledby={`group-${group.id}`}>
          <h3 id={`group-${group.id}`} className="section">
            {group.name} · {group.name_pl}
          </h3>
          <ul className="deck-grid">
            {group.cards.map((card) => (
              <li key={card.id} className="mini-card" data-group={card.group.toLowerCase()}>
                <span className="letter" aria-hidden="true">{card.letter}</span>
                <span className="title">{card.title}</span>
                <span className="sr-only">, litera {card.letter_name}. </span>
                {card.motto && <span className="motto">{card.motto}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="lead">
        <Link href="/">Wróć do rozmowy</Link>
      </p>
    </main>
  );
}
