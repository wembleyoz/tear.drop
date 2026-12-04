"use client";

// The cards of past days, newest first, with a drop on each day when the person kept a tear.
// The tears are read only to place the drops: from the account when signed in, and from this browser.

import Link from "next/link";
import { useMemo } from "react";
import { authClient } from "@/lib/auth/client";
import type { UiDay } from "@/lib/daily";
import type { AccountTear } from "@/lib/records";
import { parseTears, useKeptTears } from "../chat-storage";
import { polishDayOf, sayCalendarDay, sayCalendarMonth, sayWeekday } from "../dates";
import Drop from "../drop";
import { useAccountRecord } from "../use-account-record";

export default function Days({ days }: { days: UiDay[] }) {
  const { data: session } = authClient.useSession();
  const browser = useKeptTears();
  const tearDays = useMemo(() => new Set(parseTears(browser ?? null).map((t) => polishDayOf(t.at))), [browser]);
  return session ? <WithAccount days={days} tearDays={tearDays} /> : <List days={days} tearDays={tearDays} />;
}

function WithAccount({ days, tearDays }: { days: UiDay[]; tearDays: Set<string> }) {
  const { data } = useAccountRecord<{ tears: AccountTear[] }>("/api/tears");
  const all = useMemo(
    () => new Set([...tearDays, ...(data?.tears ?? []).map((t) => polishDayOf(t.at))]),
    [tearDays, data],
  );
  return <List days={days} tearDays={all} />;
}

function List({ days, tearDays }: { days: UiDay[]; tearDays: Set<string> }) {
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
            {month.days.map(({ date, card }, i) => {
              const today = month === months[0] && i === 0;
              const tear = tearDays.has(date);
              return (
                <li key={date} className={`day${today ? " today-row" : ""}`} data-group={card.group.toLowerCase()}>
                  <div className="when">
                    <span>{today ? "Dzisiaj" : sayWeekday(date)}</span>
                    <span>{sayCalendarDay(date)}</span>
                  </div>
                  <span className="letter" aria-hidden="true">{card.letter}</span>
                  <div className="what">
                    <div className="title">{card.title}</div>
                    {card.motto && <div className="motto">{card.motto}</div>}
                  </div>
                  {tear ? (
                    <Link href="/lzy" className="day-tear" aria-label="Tego dnia powstała łza" title="Tego dnia powstała łza">
                      <Drop />
                    </Link>
                  ) : (
                    <span className="day-tear" aria-hidden="true" />
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
