import Link from "next/link";
import { connection } from "next/server";
import { cardOfToday } from "@/lib/daily";
import { cardForUi } from "@/lib/deck";
import { TODAYS_CARD_HASH, TODAYS_CARD_HREF } from "../card-links";

/** Today's card, small, as a way into a conversation at it. `away` is for pages other than the chat. */
export default async function TodaysCard({ away = false }: { away?: boolean }) {
  await connection();
  const card = cardForUi(cardOfToday().card);
  const content = (
    <>
      <span className="label">Karta dnia</span>
      <span className="letter" aria-hidden="true">{card.letter}</span>
      <span className="title">{card.title}</span>
      {card.motto && <span className="motto">{card.motto}</span>}
      <span className="go">Porozmawiaj przy niej</span>
    </>
  );
  const props = { className: "today-teaser", "data-group": card.group.toLowerCase() };
  return away ? (
    <Link href={TODAYS_CARD_HREF} {...props}>
      {content}
    </Link>
  ) : (
    // On the chat's own page, a plain link to a hash, which the chat hears (hashchange) and turns into
    // a request. Next's Link would change the address without that event.
    <a href={`#${TODAYS_CARD_HASH}`} {...props}>
      {content}
    </a>
  );
}
