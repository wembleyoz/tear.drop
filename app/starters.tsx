"use client";

// Short ways into a first message, for people who do not know how to begin.
// Order matters: who the Witness is and what the deck is come first, the card comes last,
// the same rhythm as a conversation in which the card arrives later.
// A starter only fills the input: the person can still change it before sending.

export const STARTERS = [
  "Kim jesteś?",
  "Czym jest Teardrop?",
  "Tęsknię.",
  "Nie mogę komuś wybaczyć.",
  "Coś mnie dziś boli.",
  "Chcę się zatrzymać.",
  "Nie wiem, z czym przychodzę.",
  "Wylosuj mi kartę.",
];

export default function Starters({ onPick }: { onPick: (text: string) => void }) {
  return (
    <nav className="starters" aria-label="Jak zacząć">
      <ul>
        {STARTERS.map((text) => (
          <li key={text}>
            <button type="button" onClick={() => onPick(text)}>
              {text}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
