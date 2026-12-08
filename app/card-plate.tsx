// A card in the author's template, as a page shows it: a dark ground, a thin gold frame, a sprig in
// each corner, the letter in a circle, the name, the symbol, a gold thread and the motto. The same
// card as its picture (/card/ID/image), but laid out by the page, so the words stay sharp and
// readable on a phone. Under the letter stands the card's illustration; a letter's own card has the
// letter inside its illustration and so no circle. The affirmation is not on it: it is shown only under a saved tear.

import { illustrationSrc, isLetterCard, SPRIG_PATHS } from "@/lib/card-plate";
import type { CSSProperties } from "react";
import type { UiCard } from "@/lib/deck";

export const CORNERS = ["tl", "tr", "bl", "br"] as const;

/** A sprig for one corner, drawn in the colour of the text around it. */
export function Sprig({ corner }: { corner: (typeof CORNERS)[number] }) {
  return (
    <svg className={`plate-sprig ${corner}`} viewBox="-4 -80 60 84" aria-hidden="true">
      <g transform="rotate(-20)" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
        {SPRIG_PATHS.map((d) => (
          <path key={d} d={d} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
    </svg>
  );
}

/** `compact` is the upright card (5:7) a conversation and the card of the day on /karta-dnia show. */
export default function CardPlate({ card, compact }: { card: UiCard; compact?: boolean }) {
  // A long name (The Teardrop Bearer) is set smaller, so that it stays on one line.
  const fit = Math.min(1, 11 / card.title.length);
  return (
    <figure className={compact ? "plate compact" : "plate"} data-group={card.group.toLowerCase()}>
      {CORNERS.map((c) => (
        <Sprig key={c} corner={c} />
      ))}
      {!isLetterCard(card.group) && <div className="plate-letter" aria-hidden="true">{card.letter}</div>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="plate-art" src={illustrationSrc(card.id)} alt="" width={240} height={240} />
      <div className="plate-title" style={{ "--fit": fit } as CSSProperties}>{card.title}</div>
      <span className="sr-only">, litera {card.letter_name}. </span>
      {card.symbol && <div className="plate-symbol">{card.symbol}</div>}
      <div className="plate-thread" aria-hidden="true" />
      {card.motto && <p className="plate-motto">{card.motto}</p>}
    </figure>
  );
}
