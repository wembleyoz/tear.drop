import { connection } from "next/server";
import { cardOfToday } from "@/lib/daily";
import { cardForUi } from "@/lib/deck";
import { TODAYS_CARD_HASH } from "./card-links";
import MiniCardFace from "./mini-card";

/** Today's card, as the deck shows it, as a way into a conversation at it: on the chat's own page,
 *  and on the front page, which passes the chat's address with the hash. */
export default async function TodaysCard({ href = `#${TODAYS_CARD_HASH}` }: { href?: string }) {
  await connection();
  const card = cardForUi(cardOfToday().card);
  // A plain link: on the chat's page a bare hash, which the chat hears (hashchange) and turns into a
  // request. Next's Link would change the address without that event.
  return (
    <a href={href} className="today-card">
      <span className="label">Karta dnia</span>
      <span className="mini-card" data-group={card.group.toLowerCase()}>
        <MiniCardFace card={card} />
      </span>
      <span className="go">Spotkaj się z kartą</span>
    </a>
  );
}
