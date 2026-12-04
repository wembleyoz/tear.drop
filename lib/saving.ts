// Saving for whoever is behind a chat request, if that is a signed-in person who agreed to it.
// Nothing here may break the conversation: failures are logged without content and swallowed.

import { optionalUser } from "./auth/session";
import { conversationWriter, startConversation } from "./db/conversations";
import { logFailure } from "./log";
import type { TurnWriter } from "./record";

export async function saveNewConversation(agentSessionId: string): Promise<void> {
  try {
    const user = await optionalUser();
    if (user) await startConversation(user.id, agentSessionId);
  } catch (error) {
    logFailure("saving a new conversation", error);
  }
}

/** Null when this turn is not to be saved. */
export async function writerFor(agentSessionId: string): Promise<TurnWriter | null> {
  try {
    const user = await optionalUser();
    return user ? await conversationWriter(user.id, agentSessionId) : null;
  } catch (error) {
    logFailure("opening a saved conversation", error);
    return null;
  }
}
