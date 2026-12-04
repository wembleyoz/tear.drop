// DELETE /api/tears/:id: deletes one of the signed-in person's own tears.

import { currentUser } from "@/lib/auth/session";
import { deleteTear } from "@/lib/db/tears";
import { foreignOrigin, isId, jsonError, sameOrigin, signInFirst } from "@/lib/guard";
import { logFailure } from "@/lib/log";

export async function DELETE(request: Request, { params }: RouteContext<"/api/tears/[id]">) {
  if (!sameOrigin(request)) return foreignOrigin();
  const user = await currentUser();
  if (!user) return signInFirst();
  const { id } = await params;
  try {
    // Someone else's tear answers the same as one that does not exist.
    if (!isId(id) || !(await deleteTear(user.id, id))) return jsonError(404, "Nie ma takiej łzy.");
    return new Response(null, { status: 204 });
  } catch (error) {
    logFailure("deleting a tear", error);
    return jsonError(503, "Nie udało się teraz usunąć łzy. Spróbuj za chwilę.");
  }
}
