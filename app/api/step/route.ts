// POST /api/step { step, source? }: counts one step on the way into a conversation (the front page
// opened, its questions reached, an empty conversation opened, an arrival by "Szepnij słowo", a
// starter picked, typing begun, the consent shown, put off or given, the first message sent, the
// first answer arrived, the first tear, an error shown), under
// the campaign source the person came in by, if any. Only a daily number goes up; nothing about the
// person or the conversation is kept. A listed account of the author's is not counted, and the answer
// tells its browser to stop reporting (see lib/auth/uncounted.ts).

import { UNCOUNTED_HEADER, uncountedVisitor } from "@/lib/auth/uncounted";
import { cleanTag } from "@/lib/campaign";
import { countStep, isBrowserStep } from "@/lib/db/chat-steps";
import { foreignOrigin, jsonError, sameOrigin } from "@/lib/guard";
import { logFailure } from "@/lib/log";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return foreignOrigin();
  const body: unknown = await request.json().catch(() => null);
  const { step, source } = (body ?? {}) as { step?: unknown; source?: unknown };
  if (!isBrowserStep(step)) return jsonError(400, "Nieznany krok.");
  if (await uncountedVisitor()) return new Response(null, { status: 204, headers: { [UNCOUNTED_HEADER]: "1" } });
  let counted = 0;
  try {
    counted = await countStep(step, cleanTag(source));
  } catch (error) {
    // A count that fails must never get in the way of the conversation.
    logFailure("step count", error);
  }
  // Temporary (2026-12-16): whether the step was counted and which Vercel environment answered,
  // to confirm the counting fix on production. No counts or data are shown. Remove after.
  return new Response(null, {
    status: 204,
    headers: { "X-Teardrop-Counted": counted > 0 ? "1" : "0", "X-Teardrop-Env": process.env.VERCEL_ENV || "none" },
  });
}
