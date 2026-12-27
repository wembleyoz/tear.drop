"use client";

// The conversation on screen, and how it survives a reload: from the account when it is saved
// there, otherwise from this tab's sessionStorage. A conversation held under an account is shown
// only to that account.

import { useCallback, useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth/client";
import type { ChatItem, SavedConversation } from "@/lib/chat-items";
import {
  forgetConversation,
  forgetToken,
  readSnapshot,
  readToken,
  setCurrentConversation,
  useDataRevision,
  writeSnapshot,
  type Snapshot,
} from "./chat-storage";

const NOT_LOADED = "Nie udało się wczytać zapisanej rozmowy. Odśwież stronę albo pisz dalej.";

/** The saved conversation behind this tab's token. */
async function loadSaved(): Promise<ChatItem[]> {
  const token = readToken();
  if (!token) return [];
  const response = await fetch("/api/conversation", {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  }).catch(() => null);
  // Deleted since, for example with a withdrawn consent: nothing to go back to.
  if (response?.status === 404) {
    forgetConversation();
    return [];
  }
  const found: SavedConversation | null = response?.ok ? await response.json().catch(() => null) : null;
  if (!found) return [{ kind: "error", text: NOT_LOADED }];
  setCurrentConversation(found.id);
  if (found.ended) forgetToken();
  return found.items;
}

export function useConversation() {
  const { data, isPending, error } = authClient.useSession();
  const userId = data?.user.id ?? null;
  /** Who is here is settled. Not while loading, and not when the sign-in service fails. */
  const known = !isPending && !error;

  const [items, setItems] = useState<ChatItem[]>([]);
  const [owner, setOwner] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [restored, setRestored] = useState(false);
  const [loading, setLoading] = useState(false);
  /** While old messages are put back, so that a screen reader does not read them all out. */
  const [quiet, setQuiet] = useState(false);
  /** Grows with every new conversation, so that a late answer to an old one is dropped. */
  const generation = useRef(0);

  useEffect(() => {
    if (restored) return;
    let live = true;
    void (async () => {
      await null;
      if (!live) return;
      const snapshot: Snapshot | null = readSnapshot();
      if (snapshot?.saved) setLoading(true);
      // For a conversation held under an account, first learn who is here.
      if (snapshot?.owner && isPending) return;

      let found: ChatItem[] = [];
      let mine = snapshot;
      if (snapshot?.owner && known && snapshot.owner !== userId) {
        forgetConversation();
        mine = null;
      } else if (snapshot?.owner && !known) {
        mine = null; // kept for later, but not shown to someone who cannot be told apart
      }
      if (mine) found = mine.saved ? await loadSaved() : mine.items;
      if (!live) return;
      setLoading(false);
      if (mine && found.length) {
        setQuiet(true);
        // A reply cut off by the reload is shown as it stood.
        setItems(found.map((item) => (item.kind === "witness" ? { ...item, final: true } : item)));
        setOwner(mine.owner);
        setSaved(mine.saved);
      }
      setRestored(true);
    })();
    return () => {
      live = false;
    };
  }, [restored, isPending, known, userId]);

  useEffect(() => {
    if (!quiet) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setQuiet(false));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [quiet]);

  useEffect(() => {
    if (restored && items.length) writeSnapshot({ owner, saved, items });
  }, [restored, items, owner, saved]);

  const reset = useCallback(() => {
    generation.current++;
    forgetConversation();
    setItems([]);
    setOwner(null);
    setSaved(false);
  }, []);

  // Something was deleted on another page. A saved conversation is read again, so that what is gone
  // from the database leaves the screen too.
  const revision = useDataRevision();
  const seen = useRef(revision);
  useEffect(() => {
    if (!saved) seen.current = revision;
    if (!restored || seen.current === revision) return;
    let live = true;
    const mine = generation.current;
    void (async () => {
      // An ended conversation has no token left to ask with, so it simply leaves the screen.
      const found = readToken() ? await loadSaved() : [];
      // A failed read is tried again the next time the page is shown.
      if (!live || generation.current !== mine || found.some((item) => item.kind === "error")) return;
      seen.current = revision;
      if (!found.length) return reset();
      setQuiet(true);
      setItems(found);
    })();
    return () => {
      live = false;
    };
  }, [revision, restored, saved, reset]);

  // Signed out, or someone else signed in: the account's conversation leaves the screen.
  const stale = restored && known && owner !== null && owner !== userId;
  useEffect(() => {
    if (!stale) return;
    const timer = setTimeout(reset, 0);
    return () => clearTimeout(timer);
  }, [stale, reset]);

  /** The changes one turn may make. They stop counting once a new conversation has begun. */
  function startTurn() {
    const mine = generation.current;
    const current = () => generation.current === mine;
    const change = (next: (list: ChatItem[]) => ChatItem[]) => {
      if (current()) setItems(next);
    };
    if (known) setOwner(userId);
    return {
      current,
      add: (item: ChatItem) => change((list) => [...list, item]),
      /** Removes a message that never reached the Witness, once its words are back in the box. */
      takeBack: (item: ChatItem) => change((list) => list.filter((other) => other !== item)),
      writeWitness: (id: string, text: string, final: boolean) =>
        change((list) => {
          const at = list.findIndex((i) => i.kind === "witness" && i.id === id);
          if (at < 0) return [...list, { kind: "witness", id, text, final }];
          const before = list[at] as Extract<ChatItem, { kind: "witness" }>;
          const next = [...list];
          next[at] = { kind: "witness", id, text: final ? text : before.text + text, final };
          return next;
        }),
      setSaved: (value: boolean) => {
        if (current()) setSaved(value);
      },
    };
  }

  return { items: stale ? [] : items, saved: !stale && saved, ready: restored, loading, quiet, startTurn, reset };
}

/** One turn's hold on the conversation on screen. */
export type Turn = ReturnType<ReturnType<typeof useConversation>["startTurn"]>;
