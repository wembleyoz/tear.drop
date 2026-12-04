// One saved conversation of the signed-in person: GET reads it, DELETE removes it from the database
// and queues the deletion of its record at Anthropic.

import { currentUser } from "@/lib/auth/session";
import { deleteConversation, readConversationById } from "@/lib/db/conversations";
import { foreignOrigin, isId, jsonError, PRIVATE, sameOrigin, signInFirst } from "@/lib/guard";
import { logFailure } from "@/lib/log";
import { processRemovals } from "@/lib/removals";
import { sessionsApi } from "@/lib/witness";
import { after } from "next/server";

export const maxDuration = 60;

// Someone else's conversation answers the same as one that does not exist.
const notFound = () => jsonError(404, "Nie ma takiej rozmowy.");

export async function GET(_request: Request, { params }: RouteContext<"/api/conversations/[id]">) {
  const user = await currentUser();
  if (!user) return signInFirst();
  const { id } = await params;
  try {
    const found = isId(id) ? await readConversationById(user.id, id) : null;
    return found ? Response.json(found, { headers: PRIVATE }) : notFound();
  } catch (error) {
    logFailure("reading a saved conversation", error);
    return jsonError(503, "Nie udało się teraz wczytać rozmowy. Spróbuj za chwilę.");
  }
}

export async function DELETE(request: Request, { params }: RouteContext<"/api/conversations/[id]">) {
  if (!sameOrigin(request)) return foreignOrigin();
  const user = await currentUser();
  if (!user) return signInFirst();
  const { id } = await params;
  try {
    if (!isId(id) || !(await deleteConversation(user.id, id))) return notFound();
    after(() => processRemovals(sessionsApi));
    return new Response(null, { status: 204 });
  } catch (error) {
    logFailure("deleting a conversation", error);
    return jsonError(503, "Nie udało się teraz usunąć rozmowy. Spróbuj za chwilę.");
  }
}
