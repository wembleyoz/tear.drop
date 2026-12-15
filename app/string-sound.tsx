"use client";

// The gold line by the Witness's reply, sounding once like a plucked string when the person writes
// that they tremble. Not to stir anything: it answers what already came, and is quieter than the
// words. A standing wave that dies away, then the still line again. With reduced motion only the
// light remains. Tuned by the author on a prototype (2026-12-09): 4 px, 2.2 s.

import { useEffect, useRef, useState } from "react";

const AMPLITUDE = 4; // px at the middle of the line
const DURATION = 2200; // ms until it is still again
const FREQUENCY = 7.5; // Hz: slow enough to read as a string, not as a shake
const DELAY = 450; // ms after the reply appears
const POINTS = 24;

export default function StringSound() {
  const svg = useRef<SVGSVGElement>(null);
  const path = useRef<SVGPathElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tau = DURATION / 3.2;
    let frame = 0;
    let start = 0;

    function step(now: number) {
      if (!start) start = now + DELAY;
      // Before the delay the line is drawn straight, so it never disappears.
      const t = Math.max(0, now - start);
      const env = Math.exp(-t / tau);
      const glow = Math.min(1, t / 220) * env;
      const a = still ? 0 : AMPLITUDE * env * Math.sin((2 * Math.PI * FREQUENCY * t) / 1000);
      const h = svg.current?.parentElement?.clientHeight ?? 0;
      let d = "";
      for (let i = 0; i <= POINTS; i++) {
        const x = 6.5 + a * Math.sin((Math.PI * i) / POINTS);
        d += `${i ? " L" : "M"}${x.toFixed(2)} ${((h * i) / POINTS).toFixed(1)}`;
      }
      path.current?.setAttribute("d", d);
      if (path.current) path.current.style.strokeWidth = (1 + 0.6 * glow).toFixed(2);
      if (svg.current) {
        // The light around the string, in the theme's own gold (globals.css).
        const alpha = Math.round(glow * 200) / 255;
        svg.current.style.filter = `drop-shadow(0 0 ${(4 * glow).toFixed(1)}px rgb(var(--glow-rgb) / ${alpha.toFixed(3)}))`;
      }
      if (now - start < DURATION) frame = requestAnimationFrame(step);
      else setDone(true);
    }

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);

  if (done) return null;
  return (
    <svg ref={svg} className="string" aria-hidden="true">
      <defs>
        <linearGradient id="string-fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100%">
          <stop offset="0" style={{ stopColor: "var(--gold-soft)" }} />
          <stop offset="1" style={{ stopColor: "var(--gold-soft)" }} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path ref={path} d="M6.5 0 L6.5 0" stroke="url(#string-fade)" />
    </svg>
  );
}
