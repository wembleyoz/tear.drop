"use client";

// Short ways into a first message, for people who do not know how to begin.
// Order matters: who the Witness is and what the deck is come first, the card comes last,
// the same rhythm as a conversation in which the card arrives later.
// A starter only fills the input: the person can still change it before sending.
//
// A carousel on Embla, the engine of shadcn's Carousel: swiped on a phone, dragged with a mouse,
// moved with the arrows or the keyboard's arrow keys. It never moves by itself.

import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useState, type KeyboardEvent } from "react";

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
  const [viewport, embla] = useEmblaCarousel({ align: "start", dragFree: true, containScroll: "trimSnaps" });
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    setCanPrev(embla?.canScrollPrev() ?? false);
    setCanNext(embla?.canScrollNext() ?? false);
  }, [embla]);

  useEffect(() => {
    if (!embla) return;
    update();
    embla.on("select", update).on("reInit", update).on("scroll", update);
    return () => {
      embla.off("select", update).off("reInit", update).off("scroll", update);
    };
  }, [embla, update]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") embla?.scrollPrev();
    else if (e.key === "ArrowRight") embla?.scrollNext();
  };

  return (
    <nav className="starters" aria-label="Jak zacząć" onKeyDown={onKeyDown}>
      <button
        type="button"
        className="starters-arrow prev"
        aria-label="Wcześniejsze podpowiedzi"
        onClick={() => embla?.scrollPrev()}
        disabled={!canPrev}
      >
        ‹
      </button>
      <div className={`starters-viewport${canPrev ? " fade-start" : ""}${canNext ? " fade-end" : ""}`} ref={viewport}>
        <ul>
          {STARTERS.map((text) => (
            <li key={text}>
              <button type="button" className="starter" onClick={() => onPick(text)}>
                {text}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        className="starters-arrow next"
        aria-label="Dalsze podpowiedzi"
        onClick={() => embla?.scrollNext()}
        disabled={!canNext}
      >
        ›
      </button>
    </nav>
  );
}
