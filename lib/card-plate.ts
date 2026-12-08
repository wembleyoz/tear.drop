// The author's card template, shared by the picture of a card (card-image.tsx) and the card of the
// day on /karta-dnia (app/card-plate.tsx): a dark ground, a thin gold frame and a sprig in each corner.

export const PLATE = { ink: "#0b111a", gold: "#c9ad6e", line: "#b39a62", dim: "#8f7c52" };

/** A sprig of five leaves on a curved stem, for the top left corner: the stem starts at 0,0. */
export const SPRIG_PATHS = [
  "M0 0 C 18 -20 40 -38 70 -48",
  "M14 -14 C 10 -26 14 -34 22 -38 C 24 -28 20 -20 14 -14 Z",
  "M28 -26 C 26 -40 32 -48 40 -50 C 40 -40 36 -32 28 -26 Z",
  "M44 -37 C 44 -50 52 -56 60 -57 C 58 -48 52 -41 44 -37 Z",
  "M20 -19 C 30 -16 38 -20 42 -26 C 32 -28 26 -24 20 -19 Z",
  "M36 -31 C 46 -30 54 -34 58 -40 C 48 -41 42 -37 36 -31 Z",
];

/** Each card's illustration, by its id: gold lines on a clear ground, square (public/illustrations). */
export const illustrationSrc = (id: string) => `/illustrations/${id}.svg`;

/** A letter's key card carries its letter inside the illustration, so it needs no letter circle. */
export const isLetterCard = (group: string) => group.toLowerCase() === "script";
