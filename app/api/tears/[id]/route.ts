// DELETE /api/tears/:id: deletes one of the signed-in person's own tears.
// PATCH /api/tears/:id { recognized }: sets which qualities of the card's Light they recognized in it.

import { currentUser } from "@/lib/auth/session";
import { deleteTear, setRecognized } from "@/lib/db/tears";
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

export async function PATCH(request: Request, { params }: RouteContext<"/api/tears/[id]">) {
  if (!sameOrigin(request)) return foreignOrigin();
  const user = await currentUser();
  if (!user) return signInFirst();
  const { id } = await params;
  const body: unknown = await request.json().catch(() => null);
  try {
    if (!isId(id)) return jsonError(404, "Nie ma takiej łzy.");
    const result = await setRecognized(user.id, id, (body as { recognized?: unknown } | null)?.recognized);
    if (result === "missing") return jsonError(404, "Nie ma takiej łzy.");
    if (result === "invalid") return jsonError(400, "To nie należy do Światła tej łzy.");
    if (result === "no-consent") return jsonError(403, "Zapis nie jest włączony.");
    return new Response(null, { status: 204 });
  } catch (error) {
    logFailure("marking recognized light", error);
    return jsonError(503, "Nie udało się teraz zapisać. Spróbuj za chwilę.");
  }
}
