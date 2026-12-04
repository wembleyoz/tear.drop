// POST /api/session: starts a conversation with the Witness and returns a signed session token.

import { config } from "@/lib/config";
import { jsonError, sameOrigin } from "@/lib/guard";
import { processRemovals } from "@/lib/removals";
import { saveNewConversation } from "@/lib/saving";
import { tokenFor } from "@/lib/token";
import { createSession, LimitError, sessionsApi } from "@/lib/witness";
import { after } from "next/server";

// Leaves time for waiting deletions at Anthropic, after the answer has gone out.
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!config.chatEnabled()) return jsonError(503, "Rozmowa ze Świadkiem jest teraz wyłączona.");
  if (!sameOrigin(request)) return jsonError(403, "Niedozwolone źródło żądania.");
  // Deletions that could not be finished earlier are tried again, without holding up the answer.
  after(() => processRemovals(sessionsApi, 20_000));
  try {
    const sessionId = await createSession();
    await saveNewConversation(sessionId);
    return Response.json({ token: tokenFor(sessionId) });
  } catch (error) {
    if (error instanceof LimitError) return jsonError(429, error.message);
    console.error("create session failed:", (error as Error).message);
    return jsonError(502, "Nie udało się rozpocząć rozmowy.");
  }
}
