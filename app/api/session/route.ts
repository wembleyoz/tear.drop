// POST /api/session: starts a conversation with the Witness and returns a signed session token.

import { config } from "@/lib/config";
import { jsonError, sameOrigin } from "@/lib/guard";
import { tokenFor } from "@/lib/token";
import { createSession, LimitError } from "@/lib/witness";

export async function POST(request: Request) {
  if (!config.chatEnabled()) return jsonError(503, "Rozmowa ze Świadkiem jest teraz wyłączona.");
  if (!sameOrigin(request)) return jsonError(403, "Niedozwolone źródło żądania.");
  try {
    const sessionId = await createSession();
    return Response.json({ token: tokenFor(sessionId) });
  } catch (error) {
    if (error instanceof LimitError) return jsonError(429, error.message);
    console.error("create session failed:", (error as Error).message);
    return jsonError(502, "Nie udało się rozpocząć rozmowy.");
  }
}
