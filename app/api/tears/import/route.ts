// POST /api/tears/import { tears }: brings tears kept in this browser to the signed-in account.

import { optionalUser } from "@/lib/auth/session";
import { importTears } from "@/lib/db/tears";
import { jsonError, sameOrigin } from "@/lib/guard";
import { logFailure } from "@/lib/log";
import { readImport } from "@/lib/tear-import";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError(403, "To żądanie nie pochodzi z tej strony.");
  const body: unknown = await request.json().catch(() => null);
  try {
    const user = await optionalUser();
    if (!user) return jsonError(401, "Najpierw się zaloguj.");
    const list = readImport(body);
    if (!list) return jsonError(400, "Nie udało się odczytać łez z tej przeglądarki.");
    const imported = await importTears(user.id, list);
    if (imported === null) return jsonError(403, "Zapis nie jest włączony.");
    return Response.json({ imported }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    logFailure("importing tears", error);
    return jsonError(503, "Nie udało się teraz przenieść łez. Zostają w tej przeglądarce.");
  }
}
