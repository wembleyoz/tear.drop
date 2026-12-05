// The Light a person recognized in a tear: some of the qualities in the Light of its card, chosen by
// them, never by the app. Only qualities of that card count, each once, in the card's order.

import { getCard } from "./deck";

/** The qualities in this card's Light. Empty for a tear without a card. */
export const lightOf = (cardId: string | null | undefined): string[] =>
  (cardId && getCard(cardId)?.reading?.light) || [];

/** Reads a list of recognized qualities for a tear at this card. Null when it is not a list of
 *  texts. `foreign` says whether it named anything outside the card's Light, which was left out. */
export function readRecognized(
  value: unknown,
  cardId: string | null | undefined,
): { recognized: string[]; foreign: boolean } | null {
  if (!Array.isArray(value) || value.length > 20 || value.some((v) => typeof v !== "string")) return null;
  const light = lightOf(cardId);
  return {
    recognized: light.filter((quality) => value.includes(quality)),
    foreign: value.some((v) => !light.includes(v)),
  };
}
