// Short ways into a first message, for people who do not know how to begin. They open a direction
// of looking inward instead of offering ready-made pains to choose from, and are plain enough that
// the person's own words can easily replace them. A starter only fills the input: the person can
// still change it before sending. All of them are on screen at once, with nothing to scroll through.

import { ASK_FOR_TODAYS_CARD } from "./card-links";

/**
 * Plain words about the present, without gender, said as statements the person can take as their
 * own (the author's set, 2026-12-19). What returns, what is good now, what has frozen and may thaw,
 * a way in for someone who does not know how to start, and last the way to the card of the day: not
 * the card itself on this page, only the request, so the person still chooses to meet it.
 */
const STARTERS = [
  "Coś do mnie wraca.",
  "Piękna ta chwila.",
  "Coś we mnie zamarzło.",
  "Zacznijmy od dzisiaj.",
  ASK_FOR_TODAYS_CARD,
];

export default function Starters({ onPick }: { onPick: (text: string) => void }) {
  return (
    <nav className="starters" aria-label="Jak zacząć">
      <ul>
        {STARTERS.map((text) => (
          <li key={text}>
            <button type="button" className="starter" onClick={() => onPick(text)}>
              {text}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
