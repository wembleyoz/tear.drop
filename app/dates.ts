// Dates as the pages say them, in Polish and in the reader's own time zone.

const day = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", year: "numeric" });
const dayAndTime = new Intl.DateTimeFormat("pl-PL", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const say = (format: Intl.DateTimeFormat, iso: string | undefined) => {
  const at = new Date(iso ?? "");
  return Number.isNaN(at.getTime()) ? "" : format.format(at);
};

export const sayDay = (iso: string | undefined) => say(day, iso);
export const sayDayAndTime = (iso: string | undefined) => say(dayAndTime, iso);

const time = new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit" });
const shortDay = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long" });
const month = new Intl.DateTimeFormat("pl-PL", { month: "long", year: "numeric" });

/** Puts a list, newest first, under "Dzisiaj", "Wczoraj" and then the months. Each entry also gets
 *  what to say about its moment inside that group: the hour, or the day. */
export function groupByDay<T extends { at: string }>(list: T[], now = new Date()) {
  const today = now.toDateString();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toDateString();
  const groups: { label: string; entries: { item: T; when: string }[] }[] = [];
  for (const item of list) {
    const at = new Date(item.at);
    const recent = at.toDateString() === today ? "Dzisiaj" : at.toDateString() === yesterday ? "Wczoraj" : null;
    const label = recent ?? month.format(at);
    const entry = { item, when: recent ? time.format(at) : shortDay.format(at) };
    const last = groups.at(-1);
    if (last?.label === label) last.entries.push(entry);
    else groups.push({ label, entries: [entry] });
  }
  return groups;
}

const dayNumber = new Intl.DateTimeFormat("pl-PL", { day: "numeric" });
const localWeekday = new Intl.DateTimeFormat("pl-PL", { weekday: "long" });

/** Puts a list, newest first, under its months ("grudzień 2026"), in the reader's own time zone. Each
 *  entry gets its day of the month, its weekday and its hour. */
export function groupByMonth<T extends { at: string }>(list: T[]) {
  const groups: { label: string; entries: { item: T; day: string; weekday: string; time: string }[] }[] = [];
  for (const item of list) {
    const at = new Date(item.at);
    if (Number.isNaN(at.getTime())) continue;
    const label = month.format(at);
    const entry = { item, day: dayNumber.format(at), weekday: localWeekday.format(at), time: time.format(at) };
    const last = groups.at(-1);
    if (last?.label === label) last.entries.push(entry);
    else groups.push({ label, entries: [entry] });
  }
  return groups;
}

const calendarDay = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("pl-PL", { weekday: "long", timeZone: "UTC" });

/** A calendar date (YYYY-MM-DD, already a day in Poland) as "4 grudnia", whatever the reader's zone. */
export const sayCalendarDay = (date: string) => calendarDay.format(new Date(`${date}T00:00:00Z`));
export const sayWeekday = (date: string) => weekday.format(new Date(`${date}T00:00:00Z`));

const polishDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit" });

/** The day in Poland (YYYY-MM-DD) of a moment, as the card of the day counts days. */
export const polishDayOf = (iso: string) => {
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? "" : polishDay.format(at);
};

const calendarMonth = new Intl.DateTimeFormat("pl-PL", { month: "long", year: "numeric", timeZone: "UTC" });
/** "grudzień 2026" for a calendar date. */
export const sayCalendarMonth = (date: string) => calendarMonth.format(new Date(`${date}T00:00:00Z`));
