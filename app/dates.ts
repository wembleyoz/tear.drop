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
