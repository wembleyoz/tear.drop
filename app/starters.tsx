"use client";

// Short ways into a first message, for people who do not know how to begin. They open a direction
// of looking inward instead of offering ready-made pains to choose from: Teardrop is for curiosity
// about oneself as much as for hard moments. The person is invited to discover, not to fix oneself.
// A starter only fills the input: the person can still change it before sending.
//
// Four at a time, each on its own line and read whole: many who come are over 65, and a carousel
// that has to be swiped sideways, with the first line cut off, hid the way in. "Inne podpowiedzi"
// shows the next four.

import { useState } from "react";

/**
 * Short, plain words about the present, without gender, that do not assume a wound. One statement
 * opens the list, then what holds a person, joy and waiting, so Teardrop does not open only on what
 * is hard. What Teardrop is, the front page answers in its questions.
 */
const STARTERS = [
  "Nie jestem tym, kim mnie widzą. Jestem kimś więcej.",
  "Na czym mogę się oprzeć?",
  "Czym się dziś cieszę?",
  "Na co czekam?",
  "Co we mnie zamarzło?",
  "Co trudno mi przyjąć?",
  "Co mogę już puścić?",
  "Co do mnie wraca?",
];

const AT_ONCE = 4;
const PAGES = Math.ceil(STARTERS.length / AT_ONCE);

export default function Starters({ onPick }: { onPick: (text: string) => void }) {
  const [page, setPage] = useState(0);
  const shown = STARTERS.slice(page * AT_ONCE, page * AT_ONCE + AT_ONCE);

  return (
    <nav className="starters" aria-label="Jak zacząć">
      <ul>
        {shown.map((text) => (
          <li key={text}>
            <button type="button" className="starter" onClick={() => onPick(text)}>
              {text}
            </button>
          </li>
        ))}
      </ul>
      {PAGES > 1 && (
        <button type="button" className="starters-more" onClick={() => setPage((page + 1) % PAGES)}>
          Inne podpowiedzi
        </button>
      )}
    </nav>
  );
}
