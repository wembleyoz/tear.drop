// DELETE /api/account: deletes the signed-in person's account and everything kept for it.

import { currentUser, forgetSignIn } from "@/lib/auth/session";
import { deleteAccountData } from "@/lib/db/account-data";
import { foreignOrigin, jsonError, sameOrigin, signInFirst } from "@/lib/guard";
import { logFailure } from "@/lib/log";
import { processRemovals } from "@/lib/removals";
import { sessionsApi } from "@/lib/witness";
import { after } from "next/server";

export const maxDuration = 60;

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return foreignOrigin();
  // Asked of the sign-in service itself: a session ended elsewhere must not delete anything.
  const user = await currentUser({ fresh: true });
  if (!user) return signInFirst();
  try {
    await deleteAccountData(user.id, user.email);
  } catch (error) {
    logFailure("deleting an account", error);
    return jsonError(503, "Nie udało się teraz usunąć konta. Nic nie zostało usunięte. Spróbuj za chwilę.");
  }
  await forgetSignIn();
  after(() => processRemovals(sessionsApi));
  return new Response(null, { status: 204 });
}
