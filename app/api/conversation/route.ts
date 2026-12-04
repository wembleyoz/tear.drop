// POST /api/conversation { token }: the saved conversation behind this token, for its owner, so a
// reload brings it back. A POST, so that the token stays out of addresses and logs.

import { optionalUser } from "@/lib/auth/session";
import { readConversation } from "@/lib/db/conversations";
import { jsonError, sameOrigin } from "@/lib/guard";
import { logFailure } from "@/lib/log";
import { sessionFromToken } from "@/lib/token";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError(403, "To żądanie nie pochodzi z tej strony.");
  const body: unknown = await request.json().catch(() => null);
  try {
    const user = await optionalUser();
    if (!user) return jsonError(401, "Najpierw się zaloguj.");
    const sessionId = sessionFromToken((body as { token?: unknown } | null)?.token);
    const found = sessionId ? await readConversation(user.id, sessionId) : null;
    // Someone else's conversation answers the same as one that does not exist.
    if (!found) return jsonError(404, "Nie ma takiej rozmowy.");
    return Response.json(found, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    logFailure("reading a saved conversation", error);
    return jsonError(503, "Nie udało się teraz wczytać rozmowy.");
  }
}
