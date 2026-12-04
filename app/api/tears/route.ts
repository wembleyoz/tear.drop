// GET /api/tears: the signed-in person's own tears, the newest first.

import { currentUser } from "@/lib/auth/session";
import { listTears } from "@/lib/db/tears";
import { jsonError, PRIVATE, signInFirst } from "@/lib/guard";
import { logFailure } from "@/lib/log";

export async function GET() {
  // Outside the try block: reading the session may interrupt prerendering, see currentUser().
  const user = await currentUser();
  if (!user) return signInFirst();
  try {
    return Response.json({ tears: await listTears(user.id) }, { headers: PRIVATE });
  } catch (error) {
    logFailure("reading tears", error);
    return jsonError(503, "Nie udało się teraz wczytać łez. Spróbuj za chwilę.");
  }
}
