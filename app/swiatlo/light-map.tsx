"use client";

// The Light map. The 22 letters stand in a wheel; around each letter, its cards. A card at which a
// tear was wept lights up, with the thread to its letter and the letter itself, and burns brighter
// once the person has marked the Light they recognized in it. Over time constellations appear.
// No counts, no scores: only light. d3 draws the wheel; React keeps the list and the chosen card.

import Link from "next/link";
import { select } from "d3-selection";
// Gives selections their .transition(); imported for that alone, so the bundler keeps it.
import "d3-transition";
import { type Ref, useEffect, useMemo, useRef, useState } from "react";
import type { LightMapData } from "@/lib/deck";
import { returnToCardHref } from "../card-links";
import { sayCalendarDay } from "../dates";
import Drop from "../drop";
import { useTears, type PersonTear } from "../use-tears";

const LETTER_RING = 205;
const CARD_RING = 360;
/** Where the cards of one letter stand around its direction, in degrees, by how many it has. */
const FAN: Record<number, number[]> = { 1: [0], 2: [-4.5, 4.5], 3: [-6.5, 0, 6.5] };

const at = (radius: number, degrees: number) => {
  const r = (degrees * Math.PI) / 180;
  return { x: radius * Math.cos(r), y: radius * Math.sin(r) };
};

type Placed = LightMapData["cards"][number] & { x: number; y: number; letter: { x: number; y: number } };
type Letter = LightMapData["letters"][number] & { angle: number };

/** How long a star takes to light up, and how long after the one before it. None when asked for less motion. */
const motion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? { duration: 0, stagger: 0 }
    : { duration: 1100, stagger: 90 };

export default function LightMap({ data }: { data: LightMapData }) {
  const tears = useTears();
  const [chosen, setChosen] = useState<string | null>(null);
  const layer = useRef<SVGGElement>(null);
  const detail = useRef<HTMLElement>(null);

  const letters = useMemo<Letter[]>(
    () => data.letters.map((l, i) => ({ ...l, angle: -90 + (i * 360) / data.letters.length })),
    [data.letters],
  );

  const placed = useMemo(() => {
    const result: Placed[] = [];
    for (const letter of letters) {
      const own = data.cards.filter((c) => c.letterId === letter.id);
      const fan = FAN[own.length] ?? own.map((_, i) => (i - (own.length - 1) / 2) * 5);
      own.forEach((card, i) => {
        // The middle one of three stands a little further out, so the fan reads as one.
        const radius = own.length === 3 && i === 1 ? CARD_RING + 22 : CARD_RING;
        result.push({ ...card, ...at(radius, letter.angle + fan[i]), letter: at(LETTER_RING + 30, letter.angle) });
      });
    }
    return result;
  }, [letters, data.cards]);

  const byCard = useMemo(() => {
    const map = new Map<string, PersonTear[]>();
    for (const tear of tears) if (tear.cardId) map.set(tear.cardId, [...(map.get(tear.cardId) ?? []), tear]);
    return map;
  }, [tears]);

  const litLetters = useMemo(
    () => new Set(placed.filter((c) => byCard.has(c.id)).map((c) => c.letterId)),
    [placed, byCard],
  );
  const recognizedAt = (cardId: string) => (byCard.get(cardId) ?? []).some((t) => t.recognized.length > 0);

  // Everything recognized so far, each quality once, in the order it was first found.
  const recognized = useMemo(() => [...new Set(tears.flatMap((t) => t.recognized))], [tears]);

  const lit = placed.filter((c) => byCard.has(c.id));
  const selected = lit.find((c) => c.id === chosen) ?? null;
  const choose = (id: string) => setChosen((now) => (now === id ? null : id));

  useEffect(() => {
    if (!chosen) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    detail.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }, [chosen]);

  // d3 owns everything inside this layer: rings, threads, letters and stars, joined by id, so a
  // star that lights up later grows in place instead of the wheel being drawn again.
  useEffect(() => {
    if (!layer.current) return;
    const { duration, stagger } = motion();
    const root = select(layer.current);
    const layers = root
      .selectAll<SVGGElement, string>("g.layer")
      .data(["rings", "threads", "letters", "stars"])
      .join("g")
      .attr("class", (d) => `layer ${d}`);
    const part = (name: string) => layers.filter((d) => d === name);

    part("rings")
      .selectAll<SVGCircleElement, { r: number; cls: string }>("circle")
      .data([
        { r: LETTER_RING, cls: "ring" },
        { r: CARD_RING, cls: "ring faint" },
      ])
      .join("circle")
      .attr("class", (d) => d.cls)
      .attr("r", (d) => d.r);

    part("threads")
      .selectAll<SVGLineElement, Placed>("line")
      .data(placed, (d) => d.id)
      .join("line")
      .attr("x1", (d) => d.letter.x)
      .attr("y1", (d) => d.letter.y)
      .attr("x2", (d) => d.x)
      .attr("y2", (d) => d.y)
      .attr("class", (d) => (byCard.has(d.id) ? "thread lit" : "thread"));

    part("letters")
      .selectAll<SVGGElement, Letter>("g.letter")
      .data(letters, (d) => d.id)
      .join((enter) => {
        const g = enter.append("g");
        g.append("circle").attr("r", 27);
        g.append("text").attr("dy", "0.36em").text((d) => d.char);
        return g;
      })
      .attr("class", (d) => (litLetters.has(d.id) ? "letter lit" : "letter"))
      .attr("transform", (d) => {
        const p = at(LETTER_RING, d.angle);
        return `translate(${p.x} ${p.y})`;
      });

    const litOrder = new Map(placed.filter((c) => byCard.has(c.id)).map((c, i) => [c.id, i]));
    const stars = part("stars")
      .selectAll<SVGGElement, Placed>("g.star")
      .data(placed, (d) => d.id)
      .join((enter) => {
        const g = enter.append("g");
        g.append("circle").attr("class", "halo").attr("r", 0).attr("fill", "url(#spark)").attr("filter", "url(#glow)");
        g.append("circle").attr("class", "core").attr("r", 5).attr("fill", "url(#spark)");
        g.append("circle").attr("class", "mark").attr("r", 20);
        return g;
      })
      .attr("transform", (d) => `translate(${d.x} ${d.y})`)
      .attr("class", (d) => {
        const on = byCard.has(d.id);
        const bright = on && (byCard.get(d.id) ?? []).some((t) => t.recognized.length > 0);
        return `star${on ? " lit" : ""}${bright ? " bright" : ""}${chosen === d.id ? " chosen" : ""}`;
      })
      .on("click", (_, d) => {
        if (byCard.has(d.id)) setChosen((now) => (now === d.id ? null : d.id));
      });

    const size = (d: Placed) => {
      if (!byCard.has(d.id)) return { halo: 0, core: 5 };
      return (byCard.get(d.id) ?? []).some((t) => t.recognized.length > 0) ? { halo: 30, core: 10 } : { halo: 22, core: 8 };
    };
    const delay = (d: Placed) => (litOrder.get(d.id) ?? 0) * stagger;
    stars.select<SVGCircleElement>("circle.halo").transition().duration(duration).delay(delay).attr("r", (d) => size(d).halo);
    stars.select<SVGCircleElement>("circle.core").transition().duration(duration).delay(delay).attr("r", (d) => size(d).core);
  }, [placed, letters, byCard, litLetters, chosen]);

  return (
    <div className="light-map">
      <div className="wheel">
        <svg className="sky" viewBox="-425 -425 850 850" role="img" aria-label="Koło dwudziestu dwóch liter z kartami talii. Świecą karty, przy których popłynęła łza.">
          <defs>
            <radialGradient id="spark">
              <stop offset="0%" style={{ stopColor: "var(--spark)" }} />
              <stop offset="45%" style={{ stopColor: "var(--gold)" }} />
              <stop offset="100%" style={{ stopColor: "var(--gold-soft)" }} stopOpacity="0" />
            </radialGradient>
            <filter id="glow" x="-200%" y="-200%" width="500%" height="500%">
              <feGaussianBlur stdDeviation="9" />
            </filter>
          </defs>

          <g ref={layer} />
        </svg>
        <Drop className="center" />
      </div>

      {lit.length === 0 ? (
        <p className="lead">
          Gdy przy karcie popłynie łza, zapali się tu jej światło. <Link href="/rozmowa">Przemów</Link>
        </p>
      ) : (
        !selected && (
          <p className="map-hint">
            {lit.length === 1
              ? "Wybierz świecącą gwiazdę albo nazwę karty, by zobaczyć swoją łzę i jej Światło."
              : "Wybierz świecącą gwiazdę albo nazwę karty, by zobaczyć swoje łzy i ich Światło."}
          </p>
        )
      )}
      {lit.length > 0 && (
        <ul className="lit-cards" aria-label="Karty, które świecą">
          {lit.map((card) => (
            <li key={card.id}>
              <button
                type="button"
                className={recognizedAt(card.id) ? "bright" : undefined}
                aria-pressed={chosen === card.id}
                onClick={() => choose(card.id)}
              >
                {card.title}
              </button>
            </li>
          ))}
        </ul>
      )}

      {selected && <Detail ref={detail} card={selected} letter={letters.find((l) => l.id === selected.letterId)} tears={byCard.get(selected.id) ?? []} />}

      {recognized.length > 0 && (
        <section className="recognized" aria-labelledby="recognized-title">
          <h2 id="recognized-title" className="land-label">Światło, które rozpoznajesz</h2>
          <ul>
            {recognized.map((quality) => (
              <li key={quality}>{quality}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Detail({
  ref,
  card,
  letter,
  tears,
}: {
  ref: Ref<HTMLElement>;
  card: Placed;
  letter?: { char: string; name: string };
  tears: PersonTear[];
}) {
  const recognized = [...new Set(tears.flatMap((t) => t.recognized))];
  return (
    <section ref={ref} className="light-detail" aria-live="polite" aria-label={`Karta ${card.title}`}>
      {letter && <div className="letter" aria-hidden="true">{letter.char}</div>}
      <h2>{card.title}</h2>
      {card.motto && <p className="motto">{card.motto}</p>}
      <div className="day-tears">
        {tears.map((tear) => (
          <figure key={tear.at + tear.sentence}>
            <blockquote>{tear.sentence}</blockquote>
            <figcaption>{sayCalendarDay(tear.day)}</figcaption>
          </figure>
        ))}
      </div>
      {recognized.length > 0 ? (
        <div className="detail-light">
          <div className="card-light-label">Rozpoznane Światło</div>
          <ul>
            {recognized.map((quality) => (
              <li key={quality}>{quality}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="detail-hint">
          <Link href="/lzy">Zaznacz Światło tej łzy</Link>
        </p>
      )}
      <div className="card-tears-actions">
        <Link href={returnToCardHref(card.id)} className="talk">Wróć do tej karty</Link>
      </div>
    </section>
  );
}
