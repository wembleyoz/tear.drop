// Today's card in the welcome of the chat: a small way in for those who come without words. It is
// read at request time, so after midnight the welcome shows the new card.

import { connection } from "next/server";
import { cardOfToday } from "@/lib/daily";
import { cardForUi } from "@/lib/deck";
import { TODAYS_CARD_HASH } from "../card-links";

export default async function TodaysCard() {
  await connection();
  const card = cardForUi(cardOfToday().card);
  return (
    // A plain link to a hash on this page, which the chat hears (hashchange) and turns into a request.
    <a href={`#${TODAYS_CARD_HASH}`} className="today-teaser" data-group={card.group.toLowerCase()}>
      <span className="label">Karta dnia</span>
      <span className="letter" aria-hidden="true">{card.letter}</span>
      <span className="title">{card.title}</span>
      {card.motto && <span className="motto">{card.motto}</span>}
      <span className="go">Porozmawiaj przy niej</span>
    </a>
  );
}
