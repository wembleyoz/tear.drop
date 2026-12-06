// The picture of one card, 1200 x 630: a link preview and a ready image for a post.
// Drawn after the author's card template, laid on its side: a dark ground, a thin gold frame with a
// sprig in each corner, the card's letter in a circle, its name, its symbol, a gold thread and its
// motto. No line closes the motto off at the bottom. The affirmation is not on the picture: it is
// shown only under a saved tear.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { PLATE, SPRIG_PATHS } from "./card-plate";
import type { UiCard } from "./deck";

export const CARD_IMAGE_SIZE = { width: 1200, height: 630 };

// Marcellus for the Latin text and Frank Ruhl Libre for the letter: the site's own faces, as TTF
// files, since the image renderer reads neither woff2 nor variable fonts (assets/fonts, OFL). The
// Hebrew face holds only the 27 letter forms, cut by Google Fonts.
const fonts = Promise.all([
  readFile(join(process.cwd(), "assets/fonts/Marcellus-Regular.ttf")),
  readFile(join(process.cwd(), "assets/fonts/FrankRuhlLibre-Hebrew.ttf")),
]);

const { ink: INK, gold: GOLD, line: LINE, dim: DIM } = PLATE;
const { width: W, height: H } = CARD_IMAGE_SIZE;

// The sprig, drawn for the top left corner and mirrored for the others.
const SPRIG =
  `<g fill="none" stroke="${LINE}" stroke-width="1.4" stroke-linecap="round">` +
  SPRIG_PATHS.map((d) => `<path d="${d}"/>`).join("") +
  "</g>";

const CIRCLE = { x: 600, y: 122, r: 54 };
const THREAD_Y = 418;

// Everything but the words, as one picture under them.
const ground =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
  '<defs><linearGradient id="t" x1="0" x2="1">' +
  `<stop offset="0" stop-color="${LINE}" stop-opacity="0"/><stop offset="0.5" stop-color="${LINE}"/>` +
  `<stop offset="1" stop-color="${LINE}" stop-opacity="0"/></linearGradient></defs>` +
  `<rect width="${W}" height="${H}" fill="${INK}"/>` +
  `<rect x="30" y="30" width="${W - 60}" height="${H - 60}" rx="22" fill="none" stroke="${LINE}" stroke-width="1.6"/>` +
  `<g transform="translate(66 142) rotate(-20) scale(1.3)">${SPRIG}</g>` +
  `<g transform="translate(${W - 66} 142) scale(-1 1) rotate(-20) scale(1.3)">${SPRIG}</g>` +
  `<g transform="translate(66 ${H - 142}) scale(1 -1) rotate(-20) scale(1.3)">${SPRIG}</g>` +
  `<g transform="translate(${W - 66} ${H - 142}) scale(-1 -1) rotate(-20) scale(1.3)">${SPRIG}</g>` +
  `<circle cx="${CIRCLE.x}" cy="${CIRCLE.y}" r="${CIRCLE.r}" fill="none" stroke="${LINE}" stroke-width="1.4"/>` +
  `<rect x="${W / 2 - 170}" y="${THREAD_Y}" width="340" height="1.4" fill="url(#t)"/>` +
  `<circle cx="${W / 2}" cy="${THREAD_Y + 0.7}" r="3.5" fill="${GOLD}"/>` +
  "</svg>";
const groundUri = `data:image/svg+xml;base64,${Buffer.from(ground).toString("base64")}`;

const upper = (s: string) => s.toLocaleUpperCase("pl-PL");

/** The name shrinks so that the longest one (The Teardrop Bearer) still fits inside the frame. */
const titleSize = (title: string) => Math.min(92, Math.floor(1000 / (title.length * 0.74)));
/** Short mottos stand large; the letters' longer sentences wrap onto two or three smaller lines. */
const mottoSize = (motto: string) => (motto.length <= 50 ? 36 : motto.length <= 90 ? 30 : 26);

/** cacheControl goes out with the picture: a card changes only with a deploy, the card of the day at midnight. */
export async function cardImage(card: UiCard, cacheControl: string): Promise<ImageResponse> {
  const [marcellus, frankRuhl] = await fonts;
  const motto = card.motto ?? "";
  const line = (top: number, style: Record<string, string | number>, text: string) => (
    <div style={{ position: "absolute", top, left: 0, width: W, display: "flex", justifyContent: "center", ...style }}>
      {text}
    </div>
  );
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", position: "relative", fontFamily: "Marcellus", color: GOLD }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={groundUri} width={W} height={H} style={{ position: "absolute", top: 0, left: 0 }} />
        {line(CIRCLE.y - 38, { fontFamily: "Frank Ruhl Libre", fontSize: 68, lineHeight: 1 }, card.letter)}
        {line(
          252 - titleSize(card.title) / 2,
          { fontSize: titleSize(card.title), letterSpacing: 4, lineHeight: 1 },
          upper(card.title),
        )}
        {line(334, { fontSize: 26, letterSpacing: 6, color: DIM, lineHeight: 1 }, upper(card.symbol))}
        <div
          style={{
            position: "absolute",
            top: THREAD_Y + 36,
            left: 120,
            width: W - 240,
            display: "flex",
            justifyContent: "center",
            textAlign: "center",
            fontSize: mottoSize(motto),
            letterSpacing: 1,
            lineHeight: 1.35,
          }}
        >
          {motto}
        </div>
      </div>
    ),
    {
      ...CARD_IMAGE_SIZE,
      headers: { "Cache-Control": cacheControl },
      fonts: [
        { name: "Marcellus", data: marcellus, weight: 400, style: "normal" },
        { name: "Frank Ruhl Libre", data: frankRuhl, weight: 400, style: "normal" },
      ],
    },
  );
}
