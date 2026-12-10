// What the conversation on screen is made of. The browser builds it from the stream of a turn, and
// the server builds the same from a saved conversation.

import type { UiCard, UiTear } from "./deck";

export type ChatItem =
  | { kind: "person"; text: string }
  | { kind: "witness"; id: string; text: string; final: boolean }
  | { kind: "card"; card: UiCard }
  | { kind: "tear"; tear: UiTear }
  | { kind: "error"; text: string };

/** What /api/conversation answers. */
export type SavedConversation = { id: string; items: ChatItem[]; ended: boolean };

/** Whether the last thing the person brought has led to a tear. */
export function endedWithTear(items: ChatItem[]): boolean {
  const kinds = items.map((item) => item.kind);
  return kinds.lastIndexOf("tear") > kinds.lastIndexOf("person");
}
