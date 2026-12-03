// GET /card/draw?n=ANY: draws a random card. The server draws, never the assistant.

import { drawCard, renderCard } from "@/lib/deck";
import { text } from "@/lib/text";

export async function GET(request: Request) {
  void new URL(request.url); // reading the request keeps this route dynamic: every call is a new draw
  return text(
    "Wylosowana karta. Pokaż człowiekowi nazwę i hasło, a resztę traktuj jako mapę.\n\n" + renderCard(drawCard()),
  );
}
