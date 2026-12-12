"use client";

// Short ways into a first message, for people who do not know how to begin. They open a direction
// of looking inward instead of offering ready-made pains to choose from: Teardrop is for curiosity
// about oneself as much as for hard moments. The person is invited to discover, not to fix oneself.
// A starter only fills the input: the person can still change it before sending.
//
// A carousel on Embla, the engine of shadcn's Carousel: swiped on a phone, dragged with a mouse,
// moved with the arrows or the keyboard's arrow keys. It never moves by itself.

import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useState, type KeyboardEvent } from "react";
import { ASK_FOR_TODAYS_CARD, ASK_WHAT_IS } from "./card-links";

/**
 * Short, plain words about the present, without gender, said as statements the person can take as their own. The list opens with the front page's own
 * question, "Czym jest Teardrop?", the gentlest way in for someone who arrives here straight from a
 * link. Second, by the author's choice, "Coś we mnie zamarzło.". Third comes the way to the card of
 * the day: not the card itself on this page, only the request, so the person still chooses to meet
 * it. Then what holds a person, joy and waiting, so Teardrop does not open only
 * on what is hard.
 */
const STARTERS = [
  ASK_WHAT_IS,
  "Coś we mnie zamarzło.",
  ASK_FOR_TODAYS_CARD,
  "Szukam czegoś, na czym mogę się oprzeć.",
  "Coś mnie dziś cieszy.",
  "Na coś czekam.",
  "Trudno mi się z czymś pogodzić.",
  "Chcę coś już puścić.",
  "Coś do mnie wraca.",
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
