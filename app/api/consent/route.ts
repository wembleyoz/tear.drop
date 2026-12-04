// Consent to saving: read it, give it, withdraw it. Signed-in users only, and always their own.

import { currentUser, type User } from "@/lib/auth/session";
import { CONSENT_VERSION } from "@/lib/consent";
import { consentStatus, giveConsent, withdrawConsent } from "@/lib/db/consents";
import { foreignOrigin, jsonError, PRIVATE, sameOrigin, signInFirst } from "@/lib/guard";
import { logFailure } from "@/lib/log";
import { processRemovals } from "@/lib/removals";
import { sessionsApi } from "@/lib/witness";
import { after } from "next/server";

// Leaves time for the deletions at Anthropic that follow a withdrawal.
export const maxDuration = 60;

async function answer(user: User): Promise<Response> {
  return Response.json(await consentStatus(user.id), { headers: PRIVATE });
}

function failure(error: unknown): Response {
  logFailure("consent", error);
  return jsonError(503, "Nie udało się teraz tego sprawdzić. Spróbuj za chwilę.");
}

export async function GET() {
  // Outside the try block: reading the session may interrupt prerendering, see currentUser().
  const user = await currentUser();
  if (!user) return signInFirst();
  try {
    return await answer(user);
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return foreignOrigin();
  const user = await currentUser();
  if (!user) return signInFirst();

  const body: unknown = await request.json().catch(() => null);
  const { accepted, version } = (body ?? {}) as { accepted?: unknown; version?: unknown };
  if (accepted !== true) return jsonError(400, "Brakuje zaznaczonej zgody.");
  if (version !== CONSENT_VERSION) return jsonError(409, "Treść zgody się zmieniła. Odśwież stronę.");

  try {
    if (!(await giveConsent(user.id))) return signInFirst();
    return await answer(user);
  } catch (error) {
    return failure(error);
  }
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return foreignOrigin();
  const user = await currentUser();
  if (!user) return signInFirst();
  try {
    await withdrawConsent(user.id);
    after(() => processRemovals(sessionsApi));
    return await answer(user);
  } catch (error) {
    return failure(error);
  }
}
