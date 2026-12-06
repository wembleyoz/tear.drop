// The face of a small card in the author's template, as the deck shows it (/talia): a sprig in each
// corner, the letter in a circle, the illustration, the name and the motto under a gold thread. The element around it carries
// the class "mini-card" and the card's group, so the deck and the card of the day look the same.

import { illustrationSrc, isLetterCard } from "@/lib/card-plate";
import type { UiCard } from "@/lib/deck";
import { CORNERS, Sprig } from "./card-plate";

export default function MiniCardFace({ card }: { card: UiCard }) {
  return (
    <>
      {CORNERS.map((c) => (
        <Sprig key={c} corner={c} />
      ))}
      {!isLetterCard(card.group) && <span className="letter" aria-hidden="true">{card.letter}</span>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="art" src={illustrationSrc(card.id)} alt="" width={240} height={240} loading="lazy" />
      <span className="title">{card.title}</span>
      <span className="sr-only">, litera {card.letter_name}. </span>
      {card.motto && <span className="motto">{card.motto}</span>}
    </>
  );
}
