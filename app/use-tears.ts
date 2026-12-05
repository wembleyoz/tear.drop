"use client";

// Every tear the person has, for the pages that gather them (the calendar, the deck): from the
// account when signed in, and from this browser. Read only here in the browser.

import { useMemo } from "react";
import { authClient } from "@/lib/auth/client";
import type { AccountTear } from "@/lib/records";
import { parseTears, useKeptTears } from "./chat-storage";
import { polishDayOf } from "./dates";
import { useAccountRecord } from "./use-account-record";

export type PersonTear = {
  at: string;
  day: string;
  sentence: string;
  cardId?: string;
  cardTitle?: string;
  /** The qualities of the card's Light the person marked as recognized in this tear. */
  recognized: string[];
};

/** Oldest first. The same sentence on the same day is one tear: a tear kept in this browser and
 *  later saved to the account is not shown twice. */
export function useTears(): PersonTear[] {
  const { data: session } = authClient.useSession();
  const browser = useKeptTears();
  const { data } = useAccountRecord<{ tears: AccountTear[] }>(session ? "/api/tears" : null);
  return useMemo(() => {
    const all = [
      ...parseTears(browser ?? null).map((t) => ({ at: t.at, tear: t, recognized: t.recognized ?? [] })),
      ...(session ? (data?.tears ?? []) : []),
    ].sort((a, b) => a.at.localeCompare(b.at));
    const seen = new Map<string, PersonTear>();
    const tears: PersonTear[] = [];
    for (const { at, tear, recognized } of all) {
      const day = polishDayOf(at);
      const key = `${day}\n${tear.sentence.trim()}`;
      if (!day) continue;
      const twin = seen.get(key);
      if (twin) {
        // The same tear in both places: what was recognized in either counts.
        twin.recognized = [...new Set([...twin.recognized, ...recognized])];
        continue;
      }
      const person = { at, day, sentence: tear.sentence, cardId: tear.card_id, cardTitle: tear.card_title, recognized };
      seen.set(key, person);
      tears.push(person);
    }
    return tears;
  }, [browser, session, data]);
}
