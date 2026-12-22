// What this browser keeps. sessionStorage holds the current conversation until the tab closes:
// its token, and its content only while it is not saved to an account. localStorage holds the tears
// that are not on an account, the consent to the conversation given in this browser, and whether
// the lower part of the menu is unfolded. Where the browser refuses to keep things, all but the
// tears is held in memory until the page is loaded again (lib/browser-store.ts).

import { useSyncExternalStore } from "react";
import { forget, readStored, store } from "@/lib/browser-store";
import { endedWithTear, type ChatItem } from "@/lib/chat-items";
import { TERMS_VERSION } from "@/lib/consent";
import type { UiTear } from "@/lib/deck";

const TOKEN_KEY = "teardrop-session";
const TERMS_KEY = "teardrop-conversation-terms";
const CHAT_KEY = "teardrop-chat";
const TEARS_KEY = "teardrop-tears";
const DECLINED_KEY = "teardrop-tears-kept-here";
const CURRENT_KEY = "teardrop-conversation-id";

export type Snapshot = {
  /** The account this conversation was held under, or null if nobody was signed in. */
  owner: string | null;
  /** Saved to the account: then the content is read from there and not kept here. */
  saved: boolean;
  items: ChatItem[];
};

function readJson(kind: "session" | "local", key: string): unknown {
  try {
    return JSON.parse(readStored(kind, key) ?? "null");
  } catch {
    return null;
  }
}

/** The key of the conversation in this tab, by which the server knows it. */
export const readToken = () => readStored("session", TOKEN_KEY);
export const keepToken = (token: string) => store("session", TOKEN_KEY, token);
export const forgetToken = () => forget("session", TOKEN_KEY);

export function readSnapshot(): Snapshot | null {
  const found = readJson("session", CHAT_KEY) as Partial<Snapshot> | null;
  return found && Array.isArray(found.items)
    ? { owner: found.owner ?? null, saved: Boolean(found.saved), items: found.items }
    : null;
}

export function writeSnapshot(snapshot: Snapshot): void {
  store("session", CHAT_KEY, JSON.stringify(snapshot.saved ? { ...snapshot, items: [] } : snapshot));
}

/** Puts a saved conversation in this tab, in place of the one there. The chat reads it from the
 *  account when the page is loaded again. */
export function continueSaved(token: string, owner: string, conversationId: string): void {
  keepToken(token);
  writeSnapshot({ owner, saved: true, items: [] });
  setCurrentConversation(conversationId);
}

/** Whether replacing the conversation in this tab would lose something: one that is not saved to
 *  the account and has not come to a tear. */
export function wouldLoseCurrent(owner: string): boolean {
  const current = readSnapshot();
  if (!current || current.saved || (current.owner && current.owner !== owner)) return false;
  return current.items.some((item) => item.kind === "person") && !endedWithTear(current.items);
}

// The consent to the conversation, given in this browser: which wording, and when.

export function termsAccepted(): boolean {
  const found = readJson("local", TERMS_KEY) as { version?: unknown } | null;
  return found?.version === TERMS_VERSION;
}

export function acceptTerms(): void {
  store("local", TERMS_KEY, JSON.stringify({ version: TERMS_VERSION, at: new Date().toISOString() }));
  markDataChanged();
}

/** Whether it is given in this browser, kept up to date. Null before the page runs in the browser. */
export const useTermsAccepted = () => useSyncExternalStore<boolean | null>(subscribe, termsAccepted, () => null);

/** Withdraws it in this browser. The next message asks again. */
export function withdrawTerms(): void {
  forget("local", TERMS_KEY);
  markDataChanged();
}

export function forgetConversation(): void {
  forgetToken();
  forget("session", CHAT_KEY);
  setCurrentConversation(null);
}

/** A tear kept in this browser, with the qualities of its card's Light the person recognized in it. */
export type KeptTear = UiTear & { at: string; recognized?: string[] };

const allTears = (): unknown[] => {
  const found = readJson("local", TEARS_KEY);
  return Array.isArray(found) ? found : [];
};

const isTear = (t: unknown): t is KeptTear =>
  typeof (t as KeptTear | null)?.sentence === "string" && !!(t as KeptTear).sentence.trim();

export const readTears = (): KeptTear[] => allTears().filter(isTear);

/** The tears in what useKeptTears() gave. */
export function parseTears(raw: string | null): KeptTear[] {
  try {
    const found: unknown = JSON.parse(raw ?? "null");
    return Array.isArray(found) ? found.filter(isTear) : [];
  } catch {
    return [];
  }
}

/** Whether the browser kept it. A tear is not held in memory instead: it would seem kept, and then
 *  be gone. */
export function keepTear(tear: UiTear): boolean {
  try {
    localStorage.setItem(TEARS_KEY, JSON.stringify([...allTears(), { ...tear, at: new Date().toISOString() }]));
    return true;
  } catch {
    return false;
  }
}

const sameTear = (a: KeptTear, b: KeptTear) => a.at === b.at && a.sentence === b.sentence;

/** Sets which qualities of the card's Light the person recognized in a tear kept here. */
export function markRecognized(tear: KeptTear, recognized: string[]): void {
  const all = allTears();
  const updated = all.map((t) => (isTear(t) && sameTear(t, tear) ? { ...t, recognized } : t));
  localStorage.setItem(TEARS_KEY, JSON.stringify(updated));
}

/** Takes tears out of this browser once they are safely elsewhere. */
export function removeTears(gone: KeptTear[]): void {
  const isGone = (t: KeptTear) => gone.some((g) => sameTear(g, t));
  const left = readTears().filter((t) => !isGone(t));
  if (left.length) localStorage.setItem(TEARS_KEY, JSON.stringify(left));
  else localStorage.removeItem(TEARS_KEY);
}

/** The person chose to leave the tears in this browser, so the offer is not repeated. */
export const offerDeclined = (userId: string) => readStored("local", DECLINED_KEY) === userId;
export const declineOffer = (userId: string) => store("local", DECLINED_KEY, userId);

// Deletions made on other pages. The chat, which may be waiting out of sight with an older copy,
// reads again when this number has grown.

let revision = 0;
const listeners = new Set<() => void>();

export function markDataChanged(): void {
  revision++;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export const useDataRevision = () => useSyncExternalStore(subscribe, () => revision, () => 0);

/** What localStorage holds under the tears, as text, kept up to date. Undefined before the page runs
 *  in the browser. */
export const useKeptTears = () =>
  useSyncExternalStore<string | null | undefined>(
    subscribe,
    () => {
      try {
        return localStorage.getItem(TEARS_KEY);
      } catch {
        return null;
      }
    },
    () => undefined,
  );

// The history in the side menu is read again after a turn that was saved.

let historyRevision = 0;

export function touchHistory(): void {
  historyRevision++;
  listeners.forEach((listener) => listener());
}

export const useHistoryRevision = () => useSyncExternalStore(subscribe, () => historyRevision, () => 0);

// Which saved conversation is the one in this tab, so the side menu can mark it while the chat is on
// screen. Kept in sessionStorage with the rest of the tab's conversation, so a reload keeps it.

export function setCurrentConversation(id: string | null): void {
  if (readStored("session", CURRENT_KEY) === id) return;
  if (id) store("session", CURRENT_KEY, id);
  else forget("session", CURRENT_KEY);
  listeners.forEach((listener) => listener());
}

const currentConversation = () => readStored("session", CURRENT_KEY);

export const useCurrentConversation = () => useSyncExternalStore(subscribe, currentConversation, () => null);

// "Nowa rozmowa" pressed in the side menu. The chat may not be on screen at that moment, so the
// wish waits until it is.

let newChatWanted = false;
const chats = new Set<() => void>();

export function askForNewChat(): void {
  newChatWanted = true;
  chats.forEach((take) => take());
}

export function onNewChatWanted(begin: () => void): () => void {
  const take = () => {
    if (!newChatWanted) return;
    newChatWanted = false;
    begin();
  };
  chats.add(take);
  const waiting = setTimeout(take, 0);
  return () => {
    clearTimeout(waiting);
    chats.delete(take);
  };
}

// The lower part of the menu, unfolded by the person's own click. Only that is kept, as "1"; folded
// is the absence of the key. Other tabs follow through the storage event.

const MENU_KEY = "teardrop-menu-open";
const menuListeners = new Set<() => void>();

function subscribeMenu(listener: () => void) {
  menuListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    menuListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function menuStored(): boolean {
  try {
    return localStorage.getItem(MENU_KEY) === "1";
  } catch {
    return false;
  }
}

/** Folded on the server and until the page runs in the browser. */
export const useMenuUnfolded = () => useSyncExternalStore(subscribeMenu, menuStored, () => false);

export function keepMenuUnfolded(unfolded: boolean): void {
  try {
    if (unfolded) localStorage.setItem(MENU_KEY, "1");
    else localStorage.removeItem(MENU_KEY);
  } catch {
    // No storage: the menu still opens and closes, it just will not be remembered.
  }
  menuListeners.forEach((listener) => listener());
}
