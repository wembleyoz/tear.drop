// POST /api/session { terms, campaign? }: starts a conversation with the Witness and returns a signed
// session token. `terms` is the version of the consent to the conversation that the person gave;
// `campaign` is the campaign tag they came in by, if any, and only goes into the daily count.

import { readCampaign } from "@/lib/campaign";
import { config } from "@/lib/config";
import { TERMS_VERSION } from "@/lib/consent";
import { jsonError, sameOrigin } from "@/lib/guard";
import { processRemovals } from "@/lib/removals";
import { countConversation } from "@/lib/db/conversation-days";
import { savedAmong } from "@/lib/db/conversations";
import { queueUnsaved } from "@/lib/db/session-removals";
import { saveNewConversation } from "@/lib/saving";
import { tokenFor } from "@/lib/token";
import { sweepUnsavedNow } from "@/lib/unsaved";
import { createSession, LimitError, sessionsApi, sessionsCreatedBefore } from "@/lib/witness";
import { after } from "next/server";

// Leaves time for waiting deletions at Anthropic, after the answer has gone out.
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!config.chatEnabled()) return jsonError(503, "Rozmowa ze Świadkiem jest teraz wyłączona.");
  if (!sameOrigin(request)) return jsonError(403, "Niedozwolone źródło żądania.");
  // A conversation starts only after the consent to it, given to the current wording.
  const body: unknown = await request.json().catch(() => null);
  if ((body as { terms?: unknown } | null)?.terms !== TERMS_VERSION) {
    return jsonError(428, "Zanim zaczniesz, potrzebna jest Twoja zgoda na rozmowę. Odśwież stronę.");
  }
  // Without holding up the answer: unsaved conversations older than a week join the queue, and
  // deletions that could not be finished earlier are tried again.
  after(async () => {
    // Only in production: every copy of the site talks to the same agent, but only production's
    // database knows which of its conversations are saved. Elsewhere this would delete them.
    if (process.env.VERCEL_ENV === "production" && process.env.DATABASE_URL) {
      await sweepUnsavedNow({ listCreatedBefore: sessionsCreatedBefore, savedAmong, queue: queueUnsaved });
    }
    await processRemovals(sessionsApi, 20_000);
  });
  try {
    const sessionId = await createSession();
    // Counted after the answer, and never at the cost of the conversation itself.
    const campaign = readCampaign((body as { campaign?: unknown }).campaign);
    if (process.env.DATABASE_URL) {
      after(() => countConversation(campaign).catch((e) => console.error("conversation count failed:", (e as Error).message)));
    }
    await saveNewConversation(sessionId);
    return Response.json({ token: tokenFor(sessionId) });
  } catch (error) {
    if (error instanceof LimitError) return jsonError(429, error.message);
    console.error("create session failed:", (error as Error).message);
    return jsonError(502, "Nie udało się rozpocząć rozmowy.");
  }
}
