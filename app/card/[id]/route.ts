// GET /card/ID: one card, e.g. /card/flow-ebb or the letter key card /card/script-kaf.

import { getCard, renderCard } from "@/lib/deck";
import { text } from "@/lib/text";

export async function GET(_request: Request, ctx: RouteContext<"/card/[id]">) {
  const { id } = await ctx.params;
  const card = getCard(id);
  return card ? text(renderCard(card)) : text("Nie ma takiej karty. Spis kart: /cards", 404);
}
