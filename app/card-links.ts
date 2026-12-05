// The ways from other pages into a conversation at a card. The chat only fills the message box with
// the person's request; the Witness opens the card itself when the person sends it (todays_card
// for the card of the day, open_card for a card the person returns to).

/** Where the conversation lives. The site's front page (/) is the landing page. */
export const CHAT_PATH = "/rozmowa";

export const TODAYS_CARD_HASH = "karta-dnia";
/** From the calendar or the landing page: a conversation at the card of the day. */
export const TODAYS_CARD_HREF = `${CHAT_PATH}#${TODAYS_CARD_HASH}`;
export const ASK_FOR_TODAYS_CARD = "Chcę porozmawiać przy karcie dnia.";

export const DRAW_HASH = "niech-karta-wybierze";
/** From the landing page: a conversation that starts with a drawn card. */
export const DRAW_HREF = `${CHAT_PATH}#${DRAW_HASH}`;
export const ASK_TO_DRAW = "Niech karta mnie wybierze.";

const RETURN_PREFIX = "wroc-do-karty=";

/** From the deck: back to a card that has the person's tears. */
export const returnToCardHref = (cardId: string) => `${CHAT_PATH}#${RETURN_PREFIX}${encodeURIComponent(cardId)}`;

/** What waits in the message box after arriving with this hash (without "#"), if anything. */
export function requestForHash(hash: string, cardTitles: Record<string, string>): string | undefined {
  if (hash === TODAYS_CARD_HASH) return ASK_FOR_TODAYS_CARD;
  if (hash === DRAW_HASH) return ASK_TO_DRAW;
  if (!hash.startsWith(RETURN_PREFIX)) return undefined;
  const title = cardTitles[decodeURIComponent(hash.slice(RETURN_PREFIX.length))];
  return title ? `Chcę wrócić do karty ${title}.` : undefined;
}
