// Saving for whoever is behind a chat request, if that is a signed-in person who agreed to it.
// Nothing here may break the conversation: failures are logged without content and swallowed.

import { optionalUser } from "./auth/session";
import { conversationWriter, startConversation, type AccountWriter } from "./db/conversations";
import { logFailure } from "./log";

export async function saveNewConversation(agentSessionId: string): Promise<void> {
  try {
    const user = await optionalUser();
    if (user) await startConversation(user.id, agentSessionId);
  } catch (error) {
    logFailure("saving a new conversation", error);
  }
}

/** Whether nothing has been said in this agent session yet, so that it can still go to the account
 *  whole. Asked only when the session is not on the account. In doubt, the answer is no. */
async function isEmpty(counted: Promise<number>): Promise<boolean> {
  try {
    return (await counted) === 0;
  } catch (error) {
    logFailure("checking whether a conversation is empty", error);
    return false;
  }
}

/** Null when nothing of this turn is to be saved. Also repairs a conversation that should be on the
 *  account but is not: it was opened ahead of its first message, saving at its start failed, or consent
 *  came after it was opened. `counted` is how many messages have been sent in it. */
export async function writerFor(agentSessionId: string, counted: Promise<number>): Promise<AccountWriter | null> {
  try {
    const user = await optionalUser();
    return user ? await conversationWriter(user.id, agentSessionId, () => isEmpty(counted)) : null;
  } catch (error) {
    logFailure("opening a saved conversation", error);
    return null;
  }
}
