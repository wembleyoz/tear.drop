// The browser's storage, for what the way into a conversation cannot do without. Some private or
// embedded browsers refuse to write there, or even to be asked. What could not be written is then
// held in the page's memory, until the page is loaded again.

type Kind = "session" | "local";

const held: Record<Kind, Map<string, string>> = { session: new Map(), local: new Map() };
const area = (kind: Kind): Storage => (kind === "session" ? sessionStorage : localStorage);

export function readStored(kind: Kind, key: string): string | null {
  // Only what the browser refused is held, so it is newer than anything still written there.
  const waiting = held[kind].get(key);
  if (waiting !== undefined) return waiting;
  try {
    return area(kind).getItem(key);
  } catch {
    return null;
  }
}

export function store(kind: Kind, key: string, value: string): void {
  try {
    area(kind).setItem(key, value);
    held[kind].delete(key);
  } catch {
    held[kind].set(key, value);
  }
}

export function forget(kind: Kind, key: string): void {
  held[kind].delete(key);
  try {
    area(kind).removeItem(key);
  } catch {
    // Nothing could have been written there either.
  }
}
