"use client";

// The deck with the person's tears on it. A card that has tears carries a drop, and the drop opens
// them: the person's own sentences from that card, and a way back into a conversation at it. Only a
// card that already came to the person can be returned to; the deck itself is not a menu of cards.

import Link from "next/link";
import { useMemo, useState } from "react";
import { illustrationSrc, isLetterCard } from "@/lib/card-plate";
import type { UiCard } from "@/lib/deck";
import { returnToCardHref } from "../card-links";
import { sayCalendarDay } from "../dates";
import Drop from "../drop";
import { useTears, type PersonTear } from "../use-tears";

type Group = { id: string; name: string; name_pl: string; cards: UiCard[] };

/** What each of the four spaces gives the person, as a word and a sentence under its heading. */
const SPACES: Record<string, { word: string; line: string }> = {
  roots: { word: "Przyjęcie", line: "Nie musisz niczego udowadniać." },
  flow: { word: "Otwarcie", line: "Nie musisz jeszcze wszystkiego rozumieć." },
  void: { word: "Obecność", line: "Nie wszystko wymaga odpowiedzi." },
  light: { word: "Rozpoznanie", line: "Znaczenie należy do ciebie." },
};

const sayTears = (n: number) => (n === 1 ? "łza" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "łzy" : "łez");

export default function Deck({ groups }: { groups: Group[] }) {
  const tears = useTears();
  const byCard = useMemo(() => {
    const map = new Map<string, PersonTear[]>();
    for (const tear of tears) if (tear.cardId) map.set(tear.cardId, [...(map.get(tear.cardId) ?? []), tear]);
    return map;
  }, [tears]);
  const [open, setOpen] = useState<string | null>(null);

  return (
    <>
      {byCard.size > 0 && (
        <p className="lead deck-tears-note">Kropla przy karcie otwiera twoje łzy, które przy niej powstały.</p>
      )}
      {groups.map((group) => (
        <section key={group.id} className="deck-group" aria-labelledby={`group-${group.id}`}>
          <h3 id={`group-${group.id}`} className="section">
            {group.name_pl}
          </h3>
          {SPACES[group.id] && (
            <p className="deck-space">
              <em>{SPACES[group.id].word}.</em> {SPACES[group.id].line}
            </p>
          )}
          <ul className="deck-grid">
            {group.cards.map((card) => {
              const list = byCard.get(card.id) ?? [];
              const isOpen = open === card.id && list.length > 0;
              const panelId = `tears-${card.id}`;
              return [
                <li
                  key={card.id}
                  className={list.length ? "mini-card has-tears" : "mini-card"}
                  data-group={card.group.toLowerCase()}
                >
                  {!isLetterCard(card.group) && <span className="letter" aria-hidden="true">{card.letter}</span>}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="art" src={illustrationSrc(card.id)} alt="" width={240} height={240} loading="lazy" />
                  <span className="title">{card.title}</span>
                  <span className="sr-only">, litera {card.letter_name}. </span>
                  {card.motto && <span className="motto">{card.motto}</span>}
                  {list.length > 0 && (
                    <button
                      type="button"
                      className="card-tear"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      aria-label={isOpen ? `Schowaj łzy przy karcie ${card.title}` : `Pokaż łzy przy karcie ${card.title}: ${list.length} ${sayTears(list.length)}`}
                      onClick={() => setOpen(isOpen ? null : card.id)}
                    >
                      <Drop />
                      {list.length > 1 && <span className="count" aria-hidden="true">{list.length}</span>}
                    </button>
                  )}
                </li>,
                isOpen && (
                  <li key={panelId} id={panelId} className="card-tears" data-group={card.group.toLowerCase()}>
                    <div className="day-tears">
                      {list.map((tear) => (
                        <figure key={tear.at + tear.sentence}>
                          <blockquote>{tear.sentence}</blockquote>
                          <figcaption>{sayCalendarDay(tear.day)}</figcaption>
                        </figure>
                      ))}
                      <div className="card-tears-actions">
                        <Link href={returnToCardHref(card.id)} className="talk">Wróć do tej karty</Link>
                        <Link href="/lzy" className="more">Wszystkie łzy</Link>
                      </div>
                    </div>
                  </li>
                ),
              ];
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
