// GET /api/conversations: the signed-in person's saved conversations, the newest first.

import { currentUser } from "@/lib/auth/session";
import { listConversations } from "@/lib/db/conversations";
import { jsonError, PRIVATE, signInFirst } from "@/lib/guard";
import { logFailure } from "@/lib/log";

export async function GET() {
  // Outside the try block: reading the session may interrupt prerendering, see currentUser().
  const user = await currentUser();
  if (!user) return signInFirst();
  try {
    return Response.json({ conversations: await listConversations(user.id) }, { headers: PRIVATE });
  } catch (error) {
    logFailure("listing conversations", error);
    return jsonError(503, "Nie udało się teraz wczytać rozmów. Spróbuj za chwilę.");
  }
}
