// What a browser may send to the account, read strictly. The exercise itself need not be known: the
// rules pass over what they do not know, so an entry of an older path is still kept.

import { isId } from "../guard";
import { isEntry, NOTE_LIMIT, type Entry } from "./engine";

export const MAX_ENTRIES_PER_REQUEST = 50;

const NAME = /^[a-z0-9-]{1,64}$/;
/** The end of the year 9999: later than that a date is written in another way. */
const LAST_MOMENT = 253_402_300_799_999;

/** Only the known fields, or null when it is not an entry of ours. */
export function readEntry(value: unknown): Entry | null {
  if (!isEntry(value)) return null;
  const { id, path, exercise, level, feel, seconds, note, endedAt } = value;
  if (!isId(id) || ![path, exercise, level].every((x) => NAME.test(x))) return null;
  if (note.length > NOTE_LIMIT || endedAt > LAST_MOMENT) return null;
  return { id: id.toLowerCase(), path, exercise, level, ...(feel && { feel }), seconds, note, endedAt: Math.trunc(endedAt) };
}
