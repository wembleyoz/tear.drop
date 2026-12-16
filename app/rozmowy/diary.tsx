"use client";

// The diary: the saved conversations under their months, one row each. A conversation that ended in a
// tear shows the tear's sentence under its name. Opening a row shows the whole tear, the way back into
// the conversation and its deletion. A conversation without a tear is marked by nothing.

import Link from "next/link";
import { useId, useState } from "react";
import type { ConversationSummary } from "@/lib/records";
import { Tear } from "../chat-parts";
import ConfirmDelete from "../confirm-delete";
import { groupByMonth, sayDayAndTime } from "../dates";
import Drop from "../drop";

export default function Diary({
  conversations,
  onRemove,
}: {
  conversations: ConversationSummary[];
  onRemove: (id: string) => Promise<boolean>;
}) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="diary">
      {groupByMonth(conversations).map((month) => (
        <section key={month.label}>
          <h3 className="section">{month.label}</h3>
          <ol>
            {month.entries.map(({ item, day, weekday, time }) => (
              <Entry
                key={item.id}
                conversation={item}
                day={day}
                weekday={weekday}
                time={time}
                open={open === item.id}
                onToggle={() => setOpen(open === item.id ? null : item.id)}
                onRemove={() => onRemove(item.id)}
              />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function Entry({
  conversation,
  day,
  weekday,
  time,
  open,
  onToggle,
  onRemove,
}: {
  conversation: ConversationSummary;
  day: string;
  weekday: string;
  time: string;
  open: boolean;
  onToggle: () => void;
  onRemove: () => Promise<boolean>;
}) {
  const panel = useId();
  const name = useId();
  const { tear } = conversation;
  const kept = conversation.hasTear ? " Łzy z niej zostaną na stronie „Twoje łzy”." : "";
  return (
    <li className="diary-entry">
      <button type="button" className="diary-row" aria-expanded={open} aria-controls={panel} onClick={onToggle}>
        <span className="when">
          <span>{day}</span>
          <span>{weekday}</span>
        </span>
        <span className="diary-what">
          <span className="diary-title" id={name}>{conversation.title ?? time}</span>
          {tear && (
            <span className="diary-tear">
              <Drop />
              {tear.sentence}
            </span>
          )}
        </span>
      </button>
      <div id={panel} className="diary-open" hidden={!open}>
        {open && tear && <Tear tear={tear} />}
        <Link href={`/rozmowy/${conversation.id}`} className="more">
          Otwórz rozmowę
        </Link>
        <div className="meta">
          {[sayDayAndTime(conversation.at), conversation.cardTitle && `Karta: ${conversation.cardTitle}`]
            .filter(Boolean)
            .join(" · ")}
        </div>
        <ConfirmDelete
          label="Usuń"
          about={name}
          question={`Usunąć tę rozmowę razem z jej zapisem po stronie Anthropic?${kept} Tego nie da się cofnąć.`}
          keep="Zostaw"
          confirm="Usuń rozmowę"
          onConfirm={onRemove}
        />
      </div>
    </li>
  );
}
