// GET /api/today: the card of the day for the welcome screen, as the person sees it.

import { cardOfToday } from "@/lib/daily";
import { cardForUi } from "@/lib/deck";

export async function GET(request: Request) {
  void new URL(request.url); // dynamic: the card changes at midnight in Poland
  const { date, card } = cardOfToday();
  return Response.json({ date, card: cardForUi(card) }, { headers: { "Cache-Control": "no-store" } });
}
