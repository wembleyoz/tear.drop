// A saved conversation as a file the person can take with them: their own words, the Witness's
// replies, the cards that came and the tears. Built in the browser from what the diary already shows,
// so nothing goes anywhere else.

import type { ChatItem } from "./chat-items";
import type { ConversationDetail } from "./records";

type ExportEntry =
  | { type: "person"; text: string }
  | { type: "witness"; text: string }
  | { type: "card"; title: string; group: string; letter: string }
  | { type: "tear"; sentence: string; card?: string };

export type ConversationExport = {
  source: "Teardrop";
  title: string | null;
  started_at: string;
  ended: boolean;
  entries: ExportEntry[];
};

function entry(item: ChatItem): ExportEntry | undefined {
  switch (item.kind) {
    case "person":
      return { type: "person", text: item.text };
    case "witness":
      return item.text.trim() ? { type: "witness", text: item.text } : undefined;
    case "card":
      return { type: "card", title: item.card.title, group: item.card.group_pl, letter: item.card.letter_name };
    case "tear":
      return item.tear.card_title
        ? { type: "tear", sentence: item.tear.sentence, card: item.tear.card_title }
        : { type: "tear", sentence: item.tear.sentence };
    default:
      // A line about a failed turn belongs to that moment on screen, not to the conversation.
      return undefined;
  }
}

export function conversationExport(detail: ConversationDetail): ConversationExport {
  return {
    source: "Teardrop",
    title: detail.title,
    started_at: detail.at,
    ended: detail.ended,
    entries: detail.items.map(entry).filter((e): e is ExportEntry => e !== undefined),
  };
}

/** "teardrop-rozmowa-2026-12-16.json", by the day the conversation began. */
export function exportFileName(detail: ConversationDetail): string {
  const at = new Date(detail.at);
  const day = Number.isNaN(at.getTime())
    ? "bez-daty"
    : `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, "0")}-${String(at.getDate()).padStart(2, "0")}`;
  return `teardrop-rozmowa-${day}.json`;
}
