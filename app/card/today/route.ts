// GET /card/today: the card of the day, the same for everyone until midnight in Poland.
// The app chooses it (lib/daily.ts), never the assistant.

import { cardOfToday } from "@/lib/daily";
import { renderCard } from "@/lib/deck";
import { text } from "@/lib/text";

export async function GET(request: Request) {
  void new URL(request.url); // reading the request keeps this route dynamic: the card changes at midnight
  const { date, card } = cardOfToday();
  return text(
    `Karta dnia ${date}: ta sama dla wszystkich do północy czasu polskiego. ` +
      "Nie jest wylosowana dla tego człowieka, tylko leży dziś na stole dla każdego. " +
      "Pokaż nazwę i hasło, a resztę traktuj jako mapę.\n\n" +
      renderCard(card),
  );
}
