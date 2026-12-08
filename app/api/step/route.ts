// POST /api/step { step }: counts one step on the way into a conversation (the consent shown, put
// off or given, the first message sent, the first answer arrived, an error shown). Only a daily
// number goes up; nothing about the person or the conversation is kept.

import { countStep, isBrowserStep } from "@/lib/db/chat-steps";
import { foreignOrigin, jsonError, sameOrigin } from "@/lib/guard";
import { logFailure } from "@/lib/log";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return foreignOrigin();
  const body: unknown = await request.json().catch(() => null);
  const step = (body as { step?: unknown } | null)?.step;
  if (!isBrowserStep(step)) return jsonError(400, "Nieznany krok.");
  try {
    await countStep(step);
  } catch (error) {
    // A count that fails must never get in the way of the conversation.
    logFailure("step count", error);
  }
  return new Response(null, { status: 204 });
}
