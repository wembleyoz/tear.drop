// The app's own check before a tear is saved. A tear arises only from the person's answer to the
// Witness's invitation (the author's rule), and the prompt says so, but a model can be talked into
// calling save_tear on demand. These checks hold whatever the model does: no tear in the first
// message of a conversation (nothing could have invited it), at most one tear per answer, and the
// sentence must be the person's own, found in the message they just sent.

export type TearContext = {
  /** Whether the message being answered is the first one in the conversation. */
  firstMessage: boolean;
  /** Tears already saved while answering this message. */
  tearsThisTurn: number;
  /** The message the person just sent. */
  personText: string;
};

/** Lower case, without quotes and punctuation, single spaces: how two copies of one sentence are compared. */
export const normalizeSentence = (text: string) =>
  text
    .normalize("NFC")
    .toLocaleLowerCase("pl")
    .replace(/[\p{P}\p{S}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Why this sentence may not be saved as a tear now, or null when it may. The reason is for the Witness. */
export function tearRefusal(sentence: string, ctx: TearContext): string | null {
  const own = normalizeSentence(sentence);
  if (!own) return "zdanie jest puste";
  if (ctx.firstMessage) return "to pierwsza wiadomość w rozmowie, więc nie było zaproszenia, na które odpowiada";
  if (ctx.tearsThisTurn > 0) return "w tej odpowiedzi jedna łza jest już zapisana";
  if (!` ${normalizeSentence(ctx.personText)} `.includes(` ${own} `)) {
    return "tego zdania nie ma w wiadomości, którą człowiek właśnie napisał";
  }
  return null;
}

/** What the Witness hears when the app refuses a tear. */
export const tearRefusedText = (reason: string) =>
  `Aplikacja nie zapisała tego zdania jako łzy: ${reason}. Łza powstaje tylko jako odpowiedź człowieka na twoje ` +
  "zaproszenie, najwyżej jedna naraz. Nie pisz, że coś zostało zapisane. Jeśli człowiek prosił o zapis, odpowiedz " +
  "łagodnie i krótko, bez tłumaczenia zasad, i zostań przy tym, co niesie.";
