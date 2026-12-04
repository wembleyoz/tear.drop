// The ways from other pages into a conversation at a card. The chat only fills the message box with
// the person's request; the Witness opens the card itself when the person sends it (todays_card
// for the card of the day, open_card for a card the person returns to).

export const TODAYS_CARD_HASH = "karta-dnia";
export const ASK_FOR_TODAYS_CARD = "Chcę porozmawiać przy karcie dnia.";

const RETURN_PREFIX = "wroc-do-karty=";

/** From the deck: back to a card that has the person's tears. */
export const returnToCardHref = (cardId: string) => `/#${RETURN_PREFIX}${encodeURIComponent(cardId)}`;

/** What waits in the message box after arriving with this hash (without "#"), if anything. */
export function requestForHash(hash: string, cardTitles: Record<string, string>): string | undefined {
  if (hash === TODAYS_CARD_HASH) return ASK_FOR_TODAYS_CARD;
  if (!hash.startsWith(RETURN_PREFIX)) return undefined;
  const title = cardTitles[decodeURIComponent(hash.slice(RETURN_PREFIX.length))];
  return title ? `Chcę wrócić do karty ${title}.` : undefined;
}
