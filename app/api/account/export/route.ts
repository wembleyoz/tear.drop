// GET /api/account/export: everything kept for the signed-in account, as a JSON file.

import { currentUser } from "@/lib/auth/session";
import { exportData } from "@/lib/db/account-data";
import { jsonError, PRIVATE, signInFirst } from "@/lib/guard";
import { logFailure } from "@/lib/log";

export const maxDuration = 60;

export async function GET() {
  const user = await currentUser();
  if (!user) return signInFirst();
  try {
    const data = await exportData(user.id);
    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        ...PRIVATE,
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="teardrop-dane-${data.exportedAt.slice(0, 10)}.json"`,
      },
    });
  } catch (error) {
    logFailure("exporting account data", error);
    return jsonError(503, "Nie udało się teraz przygotować pliku. Spróbuj za chwilę.");
  }
}
