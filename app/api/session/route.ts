// POST /api/session { terms, campaign? }: starts a conversation with the Witness and returns a signed
// session token. `terms` is the version of the consent to the conversation that the person gave;
// `campaign` is the campaign tag they came in by, if any, and only goes into the daily count.

import { checkBotId } from "botid/server";
import { alertStartFailure } from "@/lib/alert";
import { readCampaign } from "@/lib/campaign";
import { optionalUser } from "@/lib/auth/session";
import { uncountedVisitor } from "@/lib/auth/uncounted";
import { config } from "@/lib/config";
import { TERMS_VERSION } from "@/lib/consent";
import { jsonError, sameOrigin } from "@/lib/guard";
import { processRemovals } from "@/lib/removals";
import { countStep, type ServerStep } from "@/lib/db/chat-steps";
import { countConversation } from "@/lib/db/conversation-days";
import { savedAmong } from "@/lib/db/conversations";
import { forgetOldStarts, noteStart, startsOf } from "@/lib/db/session-starts";
import { queueUnsaved } from "@/lib/db/session-removals";
import { saveNewConversation } from "@/lib/saving";
import { tokenFor } from "@/lib/token";
import { sweepUnsavedNow } from "@/lib/unsaved";
import { ipOf, visitorFull, visitorKey } from "@/lib/visitor";
import { createSession, LimitError, sessionsApi, sessionsCreatedBefore } from "@/lib/witness";
import { after } from "next/server";

// Leaves time for waiting deletions at Anthropic, after the answer has gone out.
export const maxDuration = 60;

/** Counts a refused start after the answer has gone out; a failed count changes nothing. */
function countRefusal(step: ServerStep): void {
  after(() => countStep(step).catch(() => {}));
}

export async function POST(request: Request) {
  if (!config.chatEnabled()) return jsonError(503, "Rozmowa ze Świadkiem jest teraz wyłączona.");
  if (!sameOrigin(request)) return jsonError(403, "Niedozwolone źródło żądania.");
  // A conversation starts only after the consent to it, given to the current wording.
  const body: unknown = await request.json().catch(() => null);
  if ((body as { terms?: unknown } | null)?.terms !== TERMS_VERSION) {
    return jsonError(428, "Zanim zaczniesz, potrzebna jest Twoja zgoda na rozmowę. Odśwież stronę.");
  }
  // Scripts and bots may not start conversations: the caps are shared, so a bot could use them up for
  // everyone. Locally this always lets the request through.
  if ((await checkBotId()).isBot) {
    countRefusal("refused-bot");
    return jsonError(403, "Nie udało się potwierdzić, że piszesz z przeglądarki. Odśwież stronę.");
  }
  const visitor = (await uncapped()) ? null : await visitorCheck(request);
  if (visitor === "full") {
    countRefusal("refused-cap");
    return jsonError(429, "Z tego miejsca zaczęło się ostatnio wiele rozmów. Spróbuj ponownie za jakiś czas.");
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
    // Counted before the session is made, so a burst of parallel requests mostly sees itself.
    if (visitor) await noteStart(visitor).catch((e) => console.error("visitor count failed:", (e as Error).message));
    const sessionId = await createSession();
    // Counted after the answer, and never at the cost of the conversation itself. The author's own
    // listed account is not counted.
    const campaign = readCampaign((body as { campaign?: unknown }).campaign);
    if (process.env.DATABASE_URL) {
      const uncounted = uncountedVisitor();
      after(async () => {
        if (await uncounted) return;
        await countConversation(campaign).catch((e) => console.error("conversation count failed:", (e as Error).message));
      });
    }
    await saveNewConversation(sessionId);
    return Response.json({ token: tokenFor(sessionId) });
  } catch (error) {
    if (error instanceof LimitError) return jsonError(429, error.message);
    console.error("create session failed:", (error as Error).message);
    after(() => alertStartFailure(error, config.agentId()));
    return jsonError(502, "Nie udało się rozpocząć rozmowy.");
  }
}

/** Whether the signed-in account is one the per-visitor cap leaves out. A sign-in service that cannot
 *  answer counts as no: the cap then holds as for anyone. */
async function uncapped(): Promise<boolean> {
  const ids = config.uncappedUsers();
  if (!ids.length) return false;
  const user = await optionalUser().catch(() => null);
  return !!user && ids.includes(user.id);
}

/** The visitor's key when they may begin another conversation, "full" when they have reached their
 *  own cap, null when there is nothing to count by (no database or no address). A database that
 *  cannot answer never stops a conversation: the shared caps still hold. */
async function visitorCheck(request: Request): Promise<string | "full" | null> {
  const ip = ipOf(request);
  if (!ip || !process.env.DATABASE_URL) return null;
  const key = visitorKey(ip, config.sessionSecret());
  try {
    const starts = await startsOf(key);
    after(() => forgetOldStarts().catch(() => {}));
    return visitorFull(starts, { hour: config.sessionsPerVisitorHour(), day: config.sessionsPerVisitorDay() }) ? "full" : key;
  } catch (error) {
    console.error("visitor check failed:", (error as Error).message);
    return null;
  }
}
