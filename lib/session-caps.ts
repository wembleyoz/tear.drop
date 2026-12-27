// The shared caps on new conversations, counted from the agent's own list of sessions.

export type Tally = { hour: number; day: number };

/** Counts a last-24-hours list, the newest first, also by the last hour. It stops at either cap, so
 *  a long list is not read to its end for nothing. */
export async function tallySessions(
  sessions: AsyncIterable<{ created_at: string }>,
  hourAgo: Date,
  caps: Tally,
): Promise<Tally> {
  const tally = { hour: 0, day: 0 };
  for await (const session of sessions) {
    tally.day++;
    if (new Date(session.created_at) >= hourAgo) tally.hour++;
    if (tally.day >= caps.day || tally.hour >= caps.hour) break;
  }
  return tally;
}

/** Whether either cap is reached, with the sessions deleted since, which the list no longer shows. */
export const capsReached = (listed: Tally, deleted: Tally, caps: Tally): boolean =>
  listed.hour + deleted.hour >= caps.hour || listed.day + deleted.day >= caps.day;

/** What a conversation opened ahead may use of a cap. Most of those are never spoken in, so they must
 *  not take the place of someone who is really beginning. */
export const forEarlyStart = (caps: Tally): Tally => ({
  hour: Math.floor(caps.hour / 2),
  day: Math.floor(caps.day / 2),
});
