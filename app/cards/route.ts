// GET /cards: every card with its id, group and motto.

import { cardIndex } from "@/lib/deck";
import { text } from "@/lib/text";

export async function GET() {
  return text("Talia Teardrop: id, nazwa, grupa, hasło. Kartę otworzysz pod /card/ID.\n\n" + cardIndex());
}
