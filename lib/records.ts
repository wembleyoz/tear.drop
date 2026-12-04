// What the pages of saved records receive from the server.

import type { ChatItem } from "./chat-items";
import type { UiTear } from "./deck";

export type AccountTear = { id: string; at: string; conversationId: string | null; tear: UiTear };

export type ConversationSummary = { id: string; at: string; cardTitle: string | null; hasTear: boolean };

export type ConversationDetail = { id: string; at: string; ended: boolean; items: ChatItem[] };
