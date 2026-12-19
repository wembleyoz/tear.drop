// The ways from other pages into a conversation, most of them at a card. The chat only fills the message box with
// the person's request; the Witness opens the card itself when the person sends it (todays_card
// for the card of the day, open_card for a card the person returns to).

/** Where the conversation lives. The site's front page (/) is the landing page. */
export const CHAT_PATH = "/rozmowa";

export const TODAYS_CARD_HASH = "karta-dnia";
/** From the calendar: a conversation at the card of the day. */
export const TODAYS_CARD_HREF = `${CHAT_PATH}#${TODAYS_CARD_HASH}`;
export const ASK_FOR_TODAYS_CARD = "Porozmawiajmy przy karcie dnia.";

/** A conversation that starts with a drawn card. No page links here any more; addresses shared
 *  earlier still work. */
export const DRAW_HASH = "niech-karta-wybierze";
export const ASK_TO_DRAW = "Niech karta mnie wybierze.";

/** The request rides in the query as well as the hash: some mobile browsers (Arc on a phone) drop
 *  the hash on the way in, and the box stayed empty. */
export const REQUEST_PARAM = "z";

/** A newcomer's question: the Witness answers it with the author's words. The front page's button
 *  carried it for a day, and it was the first starter until 2026-12-19; addresses shared then still
 *  work. */
export const WHAT_IS_HASH = "czym-jest-teardrop";
export const ASK_WHAT_IS = "Czym jest Teardrop?";

/** The front page's "Szepnij słowo" puts this sentence in the box, and the person sends it or writes
 *  their own. The whisper is in the sentence itself, so the Witness hears something quiet and
 *  intimate coming and only listens (the author's choice, 2026-12-16; from 2026-12-15 it was "Coś mi
 *  prawie dziś umknęło.", which the address still names, so shared links and the whisper-arrived
 *  count go on unbroken). The hash rides in the query too, for browsers that drop it. */
export const ALMOST_MISSED_HASH = "prawie-umknelo";
export const ALMOST_MISSED_HREF = `${CHAT_PATH}?${REQUEST_PARAM}=${ALMOST_MISSED_HASH}#${ALMOST_MISSED_HASH}`;
export const SAY_WHISPER = "Powiem ci coś szeptem.";

const RETURN_PREFIX = "wroc-do-karty=";

/** From the deck: back to a card that has the person's tears. */
export const returnToCardHref = (cardId: string) => `${CHAT_PATH}#${RETURN_PREFIX}${encodeURIComponent(cardId)}`;

/** From "Twoje łzy": back to a tear, so the person can see how their own sentence sounds today. The
 *  sentence travels in this tab's sessionStorage, never in the address, where history would keep it. */
export const RETURN_TEAR_HASH = "wroc-do-lzy";
export const RETURN_TEAR_HREF = `${CHAT_PATH}#${RETURN_TEAR_HASH}`;
const RETURN_TEAR_KEY = "teardrop-return-to-tear";

export type ReturnTear = { sentence: string; cardId?: string };

/** Called on the click that leads to RETURN_TEAR_HREF. */
export function rememberTearToReturn(tear: ReturnTear) {
  try {
    sessionStorage.setItem(RETURN_TEAR_KEY, JSON.stringify(tear));
  } catch {
    // Without storage the chat simply opens empty.
  }
}

/** The tear the person came back to, once: it is forgotten as soon as it is read. */
export function takeTearToReturn(): ReturnTear | undefined {
  try {
    const raw = sessionStorage.getItem(RETURN_TEAR_KEY);
    sessionStorage.removeItem(RETURN_TEAR_KEY);
    const tear = raw ? (JSON.parse(raw) as ReturnTear) : undefined;
    return typeof tear?.sentence === "string" && tear.sentence.trim() ? tear : undefined;
  } catch {
    return undefined;
  }
}

/** The person's own sentence, word for word, and the card it was wept at, so the Witness can open it. */
export function requestForTear(tear: ReturnTear, cardNames: Record<string, string>): string {
  const name = tear.cardId ? cardNames[tear.cardId] : undefined;
  const sentence = `„${tear.sentence.trim()}”`;
  return name ? `Chcę wrócić do mojej łzy przy karcie ${name}: ${sentence}` : `Chcę wrócić do mojej łzy: ${sentence}`;
}

/** What waits in the message box after arriving with this hash (without "#"), if anything. */
export function requestForHash(hash: string, cardTitles: Record<string, string>): string | undefined {
  if (hash === TODAYS_CARD_HASH) return ASK_FOR_TODAYS_CARD;
  if (hash === DRAW_HASH) return ASK_TO_DRAW;
  if (hash === WHAT_IS_HASH) return ASK_WHAT_IS;
  if (hash === ALMOST_MISSED_HASH) return SAY_WHISPER;
  if (!hash.startsWith(RETURN_PREFIX)) return undefined;
  const title = cardTitles[decodeURIComponent(hash.slice(RETURN_PREFIX.length))];
  return title ? `Chcę wrócić do karty ${title}.` : undefined;
}
