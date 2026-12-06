// A card in the author's template, as a page shows it: a dark ground, a thin gold frame, a sprig in
// each corner, the letter in a circle, the name, the symbol, a gold thread and the motto. The same
// card as its picture (/card/ID/image), but laid out by the page, so the words stay sharp and
// readable on a phone. The affirmation is not on it: it is shown only under a saved tear.

import { SPRIG_PATHS } from "@/lib/card-plate";
import type { CSSProperties } from "react";
import type { UiCard } from "@/lib/deck";

const CORNERS = ["tl", "tr", "bl", "br"] as const;

function Sprig({ corner }: { corner: (typeof CORNERS)[number] }) {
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

export default function CardPlate({ card }: { card: UiCard }) {
  // A long name (The Teardrop Bearer) is set smaller, so that it stays on one line.
  const fit = Math.min(1, 11 / card.title.length);
  return (
    <figure className="plate" data-group={card.group.toLowerCase()}>
      {CORNERS.map((c) => (
        <Sprig key={c} corner={c} />
      ))}
      <div className="plate-letter" aria-hidden="true">{card.letter}</div>
      <div className="plate-title" style={{ "--fit": fit } as CSSProperties}>{card.title}</div>
      {card.symbol && <div className="plate-symbol">{card.symbol}</div>}
      <div className="plate-thread" aria-hidden="true" />
      {card.motto && <p className="plate-motto">{card.motto}</p>}
    </figure>
  );
}
