// GET /card/today/image: the card of the day as a 1200 x 630 picture, for the day's post.
// It changes at midnight in Poland, so caches keep it only briefly.

import { cardImage } from "@/lib/card-image";
import { cardOfToday } from "@/lib/daily";
import { cardForUi } from "@/lib/deck";

export async function GET(request: Request) {
  void new URL(request.url); // reading the request keeps this route dynamic: the card changes at midnight
  return cardImage(cardForUi(cardOfToday().card), "public, max-age=300, s-maxage=300");
}
