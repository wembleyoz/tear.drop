// GET /search?q=WORDS: search the deck (cards, Gospel passages, manifest).

import { renderSearch, searchDeck } from "@/lib/deck";
import { text } from "@/lib/text";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  return text(renderSearch(query, searchDeck(query), "adres /card/ID"));
}
