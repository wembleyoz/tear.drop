// The per-visitor count of new conversations. See sessionStarts in schema.ts.

import { and, count, eq, gt, lt, sql } from "drizzle-orm";
import { db } from "./client";
import { sessionStarts } from "./schema";

const ago = (ms: number) => new Date(Date.now() - ms);

/** How many conversations this visitor began in the last hour and the last 24 hours. */
export async function startsOf(visitor: string): Promise<{ hour: number; day: number }> {
  const [row] = await db()
    .select({
      hour: sql<number>`count(*) filter (where ${sessionStarts.startedAt} > ${ago(3600_000)})`.mapWith(Number),
      day: count(),
    })
    .from(sessionStarts)
    .where(and(eq(sessionStarts.visitor, visitor), gt(sessionStarts.startedAt, ago(86_400_000))));
  return { hour: row?.hour ?? 0, day: row?.day ?? 0 };
}

export async function noteStart(visitor: string): Promise<void> {
  await db().insert(sessionStarts).values({ visitor });
}

/** Rows older than a day are no longer needed for any cap. */
export async function forgetOldStarts(): Promise<void> {
  await db().delete(sessionStarts).where(lt(sessionStarts.startedAt, ago(86_400_000)));
}
