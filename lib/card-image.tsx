// The picture of one card, 1200 x 630: a link preview and a ready image for a post.
// Drawn after the author's card template, laid on its side: a dark ground, a thin gold frame with a
// sprig in each corner, the card's illustration on the left, and on the right its letter in a circle,
// its name, its symbol, a gold thread and its motto. A letter's own card carries the letter inside its
// illustration, so it has no circle. No line closes the motto off at the bottom. The affirmation is not on the picture: it is
// shown only under a saved tear.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { isLetterCard, PLATE, SPRIG_PATHS } from "./card-plate";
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

// The illustration stands on the left; the words keep to a column on the right.
const ART = { x: 290, y: 315, size: 300 };
const COL = { x: 790, width: 600 };
const CIRCLE = { y: 112, r: 48 };
const THREAD_Y = 360;

/** Everything but the words and the illustration, as one picture under them. Without the circle,
 *  everything below it moves up by `lift`. */
const groundFor = (circle: boolean, lift: number) =>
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
  (circle ? `<circle cx="${COL.x}" cy="${CIRCLE.y}" r="${CIRCLE.r}" fill="none" stroke="${LINE}" stroke-width="1.4"/>` : "") +
  `<rect x="${COL.x - 150}" y="${THREAD_Y - lift}" width="300" height="1.4" fill="url(#t)"/>` +
  `<circle cx="${COL.x}" cy="${THREAD_Y - lift + 0.7}" r="3.5" fill="${GOLD}"/>` +
  "</svg>";
const svgUri = (svg: string | Buffer) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
const LIFT = 44;
const grounds = { withCircle: svgUri(groundFor(true, 0)), withoutCircle: svgUri(groundFor(false, LIFT)) };

/** The card's illustration, from public/illustrations (traced into the build in next.config.ts). */
const illustration = (id: string) => readFile(join(process.cwd(), "public/illustrations", `${id}.svg`)).then(svgUri, () => null);

const upper = (s: string) => s.toLocaleUpperCase("pl-PL");

/** The name shrinks so that the longest one (The Teardrop Bearer) still fits inside its column. */
const titleSize = (title: string) => Math.min(80, Math.floor(540 / (title.length * 0.74)));
/** So does the symbol: the letters' symbols are the longest. */
const symbolSize = (symbol: string) => Math.min(24, Math.floor(560 / (symbol.length * 0.82)));
/** Short mottos stand large; the letters' longer sentences wrap onto three or four smaller lines. */
const mottoSize = (motto: string) => (motto.length <= 50 ? 32 : motto.length <= 90 ? 28 : 25);

/** cacheControl goes out with the picture: a card changes only with a deploy, the card of the day at midnight. */
export async function cardImage(card: UiCard, cacheControl: string): Promise<ImageResponse> {
  const [[marcellus, frankRuhl], art] = await Promise.all([fonts, illustration(card.id)]);
  const circle = !isLetterCard(card.group);
  const lift = circle ? 0 : LIFT;
  const motto = card.motto ?? "";
  const line = (top: number, style: Record<string, string | number>, text: string) => (
    <div
      style={{
        position: "absolute",
        top: top - lift,
        left: COL.x - COL.width / 2,
        width: COL.width,
        display: "flex",
        justifyContent: "center",
        textAlign: "center",
        ...style,
      }}
    >
      {text}
    </div>
  );
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", position: "relative", fontFamily: "Marcellus", color: GOLD }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={circle ? grounds.withCircle : grounds.withoutCircle} width={W} height={H} style={{ position: "absolute", top: 0, left: 0 }} />
        {art && (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
          <img
            src={art}
            width={ART.size}
            height={ART.size}
            style={{ position: "absolute", top: ART.y - ART.size / 2, left: ART.x - ART.size / 2 }}
          />
        )}
        {circle && line(CIRCLE.y - 34, { fontFamily: "Frank Ruhl Libre", fontSize: 60, lineHeight: 1 }, card.letter)}
        {line(
          232 - titleSize(card.title) / 2,
          { fontSize: titleSize(card.title), letterSpacing: 4, lineHeight: 1 },
          upper(card.title),
        )}
        {line(296, { fontSize: symbolSize(card.symbol), letterSpacing: 5, color: DIM, lineHeight: 1 }, upper(card.symbol))}
        {line(THREAD_Y + 30, { fontSize: mottoSize(motto), letterSpacing: 1, lineHeight: 1.35, padding: "0 40px" }, motto)}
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
