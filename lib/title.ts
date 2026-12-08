// A conversation's name in the history, given by Claude from the person's first message, the way a
// chat is named in Claude itself. It is asked beside the Witness's answer, so nobody waits for it.

import { MAX_TITLE_CHARS } from "./conversation-title";
import { anthropic } from "./witness";

const MODEL = "claude-haiku-5-5";

const SYSTEM = `Nadajesz tytuł rozmowie w Teardrop, kontemplacyjnej talii kart. Tytuł widzi tylko ten człowiek, w historii swoich rozmów.

Dostajesz pierwszą wiadomość człowieka. Odpowiedz samym tytułem: dwa do pięciu słów po polsku, bez cudzysłowów, bez kropki na końcu, wielka litera tylko na początku.
- Nazwij to, z czym człowiek przychodzi, jego słowami, gdy się da.
- Nie oceniaj, nie diagnozuj i nie dopisuj niczego, czego nie powiedział.
- Bez form zależnych od płci człowieka.
- Gdy wiadomość nie mówi, o czym jest rozmowa (powitanie, samo „wylosuj kartę”), odpowiedz jednym znakiem: -`;

/** A title for this first message, or null when it does not say what the conversation is about. */
export async function titleFor(firstMessage: string): Promise<string | null> {
  const response = await anthropic().messages.create({
    model: MODEL,
    max_tokens: 60,
    thinking: { type: "disabled" },
    output_config: { effort: "low" },
    system: SYSTEM,
    messages: [{ role: "user", content: firstMessage }],
  });
  const text = response.content
    .map((block) => (block.type === "text" ? block.text : ""))
    .join("")
    .trim()
    .replace(/^["„”'«»]+|["„”'«».]+$/g, "")
    .trim();
  if (!text || text === "-" || text.length > MAX_TITLE_CHARS) return null;
  return text;
}
