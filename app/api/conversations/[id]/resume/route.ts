// POST /api/conversations/:id/resume: a token for a saved conversation of the signed-in person, so
// that it can be continued. It starts no session and sends nothing to the agent, so it costs
// nothing. The session keeps its own budget and message limit.

import { currentUser } from "@/lib/auth/session";
import { config } from "@/lib/config";
import { consentStatus } from "@/lib/db/consents";
import { endConversation, findToContinue } from "@/lib/db/conversations";
import { foreignOrigin, isId, jsonError, PRIVATE, sameOrigin, signInFirst } from "@/lib/guard";
import { logFailure } from "@/lib/log";
import { sessionState } from "@/lib/session-state";
import { tokenFor } from "@/lib/token";
import { sessionReader } from "@/lib/witness";

// Someone else's conversation answers the same as one that does not exist.
const notFound = () => jsonError(404, "Nie ma takiej rozmowy.");
// 410: this conversation cannot be continued any more, now or later.
const closed = (why: string) => jsonError(410, why);
const finished = () => closed("Ta rozmowa doszła do swojego końca. Można ją tylko czytać.");

export async function POST(request: Request, { params }: RouteContext<"/api/conversations/[id]/resume">) {
  if (!sameOrigin(request)) return foreignOrigin();
  if (!config.chatEnabled()) return jsonError(503, "Rozmowa ze Świadkiem jest teraz wyłączona.");
  const user = await currentUser();
  if (!user) return signInFirst();
  const { id } = await params;
  try {
    const found = isId(id) ? await findToContinue(user.id, id) : null;
    if (!found) return notFound();
    // Without a standing consent the next messages would not be saved with the rest.
    if (!(await consentStatus(user.id)).given) {
      return jsonError(409, "Żeby wrócić do tej rozmowy, trzeba włączyć zapis w ustawieniach.");
    }
    if (found.ended) return finished();
    const state = await sessionState(sessionReader, found.agentSessionId, config.maxTurns());
    if (state === "open") return Response.json({ token: tokenFor(found.agentSessionId) }, { headers: PRIVATE });
    // Remembered, so that the page stops offering it.
    await endConversation(user.id, id);
    return state === "finished" ? finished() : closed("Świadek nie ma już zapisu tej rozmowy. Można ją tylko czytać.");
  } catch (error) {
    logFailure("continuing a conversation", error);
    return jsonError(503, "Nie udało się teraz wrócić do tej rozmowy. Spróbuj za chwilę.");
  }
}
