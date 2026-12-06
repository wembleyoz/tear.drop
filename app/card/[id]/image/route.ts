// GET /card/ID/image: the card as a 1200 x 630 picture, e.g. /card/archetypes-silence/image.
// For a post or a link preview. The cards change only with a deploy, so a cache may keep it for a day.

import { cardImage } from "@/lib/card-image";
import { cardForUi, getCard } from "@/lib/deck";
import { text } from "@/lib/text";

export async function GET(_request: Request, ctx: RouteContext<"/card/[id]/image">) {
  const { id } = await ctx.params;
  const card = getCard(id);
  if (!card) return text("Nie ma takiej karty. Spis kart: /cards", 404);
  return cardImage(cardForUi(card), "public, max-age=3600, s-maxage=86400");
}
