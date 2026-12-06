import { connection } from "next/server";
import { cardOfToday } from "@/lib/daily";
import { cardForUi } from "@/lib/deck";
import { TODAYS_CARD_HASH } from "../card-links";

/** Today's card, small, as a way into a conversation at it, on the chat's own page. */
export default async function TodaysCard() {
  await connection();
  const card = cardForUi(cardOfToday().card);
  const content = (
    <>
      <span className="label">Karta dnia</span>
      <span className="letter" aria-hidden="true">{card.letter}</span>
      <span className="title">{card.title}</span>
      {card.motto && <span className="motto">{card.motto}</span>}
      <span className="go">Spotkaj się z kartą</span>
    </>
  );
  const props = { className: "today-teaser", "data-group": card.group.toLowerCase() };
  // A plain link to a hash, which the chat hears (hashchange) and turns into a request. Next's Link
  // would change the address without that event.
  return (
    <a href={`#${TODAYS_CARD_HASH}`} {...props}>
      {content}
    </a>
  );
}
