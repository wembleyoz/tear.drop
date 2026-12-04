"use client";

// The card of the day on the welcome screen: the same card for everyone until midnight in Poland.
// It only lies on the table. The conversation opens it when the person asks (the agent's todays_card).

import Link from "next/link";
import { useEffect, useState } from "react";
import type { UiCard } from "@/lib/deck";
import { sayCalendarDay } from "./dates";

export const ASK_FOR_TODAYS_CARD = "Chcę porozmawiać przy karcie dnia.";

export default function TodayCard({ onOpen }: { onOpen: (text: string) => void }) {
  const [today, setToday] = useState<{ date: string; card: UiCard } | null>(null);

  useEffect(() => {
    let live = true;
    void fetch("/api/today", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => live && body?.card && setToday(body))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  if (!today) return null;
  const { date, card } = today;
  return (
    <section className="today" data-group={card.group.toLowerCase()} aria-labelledby="today-title">
      <p className="today-label">Karta dnia · {sayCalendarDay(date)}</p>
      <div className="today-body">
        <span className="letter" aria-hidden="true">{card.letter}</span>
        <div>
          <h2 id="today-title" className="title">{card.title}</h2>
          {card.motto && <p className="motto">{card.motto}</p>}
        </div>
      </div>
      <div className="today-actions">
        <button type="button" onClick={() => onOpen(ASK_FOR_TODAYS_CARD)}>Porozmawiaj przy niej</button>
        <Link href="/dni">Karty dni</Link>
      </div>
    </section>
  );
}
