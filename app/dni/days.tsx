"use client";

// The cards of past days, newest first. A day with a tear has a drop, and the drop opens that
// day's tears: the person's own sentences, beside the card the day had. A personal journal of
// recognitions, read only here in the browser: from the account when signed in, and from this browser.

import Link from "next/link";
import { useMemo, useState } from "react";
import type { UiDay } from "@/lib/daily";
import { Card } from "../chat-parts";
import { sayCalendarDay, sayCalendarMonth, sayWeekday } from "../dates";
import Drop from "../drop";
import { TODAYS_CARD_HASH } from "../card-links";
import { useTears, type PersonTear } from "../use-tears";

type TearsByDay = Map<string, PersonTear[]>;

export default function Days({ days }: { days: UiDay[] }) {
  const all = useTears();
  const tears = useMemo(() => {
    const byDay: TearsByDay = new Map();
    for (const tear of all) byDay.set(tear.day, [...(byDay.get(tear.day) ?? []), tear]);
    return byDay;
  }, [all]);
  return <List days={days} tears={tears} />;
}

/** The drop that opens a day's tears, and what it opens. */
function useTearToggle(date: string, dayCard: string, tears: TearsByDay) {
  const [open, setOpen] = useState(false);
  const list = tears.get(date) ?? [];
  const id = `tears-${date}`;
  const button = list.length ? (
    <button
      type="button"
      className="day-tear"
      aria-expanded={open}
      aria-controls={id}
      aria-label={open ? "Schowaj łzy z tego dnia" : list.length > 1 ? `Pokaż łzy z tego dnia (${list.length})` : "Pokaż łzę z tego dnia"}
      onClick={() => setOpen((o) => !o)}
    >
      <Drop />
    </button>
  ) : null;
  const panel =
    list.length && open ? (
      <div className="day-tears" id={id}>
        {list.map((tear) => (
          <figure key={tear.at + tear.sentence}>
            <blockquote>{tear.sentence}</blockquote>
            {/* The card is named only when it was not this day's card, which is already on screen. */}
            {tear.cardTitle && tear.cardTitle !== dayCard && <figcaption>przy karcie {tear.cardTitle}</figcaption>}
          </figure>
        ))}
        <Link href="/lzy" className="more">Wszystkie łzy</Link>
      </div>
    ) : null;
  return { button, panel };
}

function List({ days, tears }: { days: UiDay[]; tears: TearsByDay }) {
  const [today, ...earlier] = days;
  if (!today) return null;
  return (
    <>
      <Today day={today} tears={tears} />
      {earlier.length > 0 && <Earlier days={earlier} tears={tears} />}
    </>
  );
}

function Today({ day, tears }: { day: UiDay; tears: TearsByDay }) {
  const { button, panel } = useTearToggle(day.date, day.card.title, tears);
  return (
    <section className="day-highlight" aria-labelledby="today-heading">
      <h2 id="today-heading" className="day-highlight-label">
        Dzisiaj · {sayCalendarDay(day.date)}
      </h2>
      <Card card={day.card} />
      <div className="day-highlight-actions">
        <Link href={`/#${TODAYS_CARD_HASH}`} className="talk">Porozmawiaj przy niej</Link>
        {button}
      </div>
      {panel}
    </section>
  );
}

function Earlier({ days, tears }: { days: UiDay[]; tears: TearsByDay }) {
  const months: { label: string; days: UiDay[] }[] = [];
  for (const day of days) {
    const label = sayCalendarMonth(day.date);
    if (months.at(-1)?.label === label) months.at(-1)!.days.push(day);
    else months.push({ label, days: [day] });
  }
  return (
    <div className="days">
      {months.map((month) => (
        <section key={month.label}>
          <h3 className="section">{month.label}</h3>
          <ol>
            {month.days.map((day) => (
              <Day key={day.date} day={day} tears={tears} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function Day({ day: { date, card }, tears }: { day: UiDay; tears: TearsByDay }) {
  const { button, panel } = useTearToggle(date, card.title, tears);
  return (
    <li className="day" data-group={card.group.toLowerCase()}>
      <div className="when">
        <span>{sayWeekday(date)}</span>
        <span>{sayCalendarDay(date)}</span>
      </div>
      <span className="letter" aria-hidden="true">{card.letter}</span>
      <div className="what">
        <div className="title">{card.title}</div>
        {card.motto && <div className="motto">{card.motto}</div>}
      </div>
      {button ?? <span className="day-tear" aria-hidden="true" />}
      {panel}
    </li>
  );
}
