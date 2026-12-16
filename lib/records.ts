// What the pages of saved records receive from the server.

import type { ChatItem } from "./chat-items";
import type { UiTear } from "./deck";

export type AccountTear = {
  id: string;
  at: string;
  conversationId: string | null;
  tear: UiTear;
  /** The qualities of the card's Light the person marked as recognized in this tear. */
  recognized: string[];
};

export type ConversationSummary = {
  id: string;
  at: string;
  /** The name Claude gave it, null until then. */
  title: string | null;
  cardTitle: string | null;
  hasTear: boolean;
  /** The latest tear saved from it, only when the diary asks for it (see listConversations). */
  tear?: UiTear | null;
};

export type ConversationDetail = { id: string; at: string; title: string | null; ended: boolean; items: ChatItem[] };
