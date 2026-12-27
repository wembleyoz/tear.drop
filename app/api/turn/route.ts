// POST /api/turn { token, text, campaign? }: sends one message to the Witness and streams the reply back
// as Server-Sent Events (see UiEvent in lib/witness.ts). For a signed-in person who agreed to saving,
// the turn is saved on the way, and the X-Teardrop-Saved header says so (X-Teardrop-Conversation says
// which saved conversation it is, so the side menu can mark it). Of a conversation that is
// not on the account, only the tears are saved, each one's event says so. The first message of a
// conversation adds it to the daily count, under the campaign the person came in by, if any.

import { uncountedVisitor } from "@/lib/auth/uncounted";
import { readCampaign } from "@/lib/campaign";
import { config } from "@/lib/config";
import { countConversation } from "@/lib/db/conversation-days";
import { jsonError, sameOrigin } from "@/lib/guard";
import { recordTurn } from "@/lib/record";
import { writerFor } from "@/lib/saving";
import { titleFor } from "@/lib/title";
import { logFailure } from "@/lib/log";
import { sessionFromToken } from "@/lib/token";
import { countUserMessages, runTurn, type UiEvent } from "@/lib/witness";
import { after } from "next/server";

// A turn with a card draw and a tool round trip usually takes 5 to 20 seconds.
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!config.chatEnabled()) return jsonError(503, "Rozmowa ze Świadkiem jest teraz wyłączona.");
  if (!sameOrigin(request)) return jsonError(403, "Niedozwolone źródło żądania.");

  let body: { token?: unknown; text?: unknown; campaign?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Nieprawidłowe żądanie.");
  }
  const sessionId = sessionFromToken(body.token);
  if (!sessionId) return jsonError(401, "Nieznana rozmowa. Zacznij nową.");
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) return jsonError(400, "Pusta wiadomość.");
  if (text.length > config.maxMessageChars()) {
    return jsonError(413, `Wiadomość jest za długa (najwyżej ${config.maxMessageChars()} znaków).`);
  }

  // Counted once, for all who need it, while the account is being asked.
  const counted = countUserMessages(sessionId, config.maxTurns());
  counted.catch(() => {}); // runTurn() tells of the failure

  let tellBegun: (begun: boolean) => void = () => {};
  if (process.env.DATABASE_URL) {
    // Counted after the answer, and never at the cost of the conversation itself. The author's own
    // listed account is not counted.
    const begun = new Promise<boolean>((resolve) => (tellBegun = resolve));
    const campaign = readCampaign(body.campaign);
    const uncounted = uncountedVisitor();
    after(async () => {
      if (!(await begun) || (await uncounted)) return;
      await countConversation(campaign).catch((e) => console.error("conversation count failed:", (e as Error).message));
    });
  }

  const writer = await writerFor(sessionId, counted);
  // An untitled saved conversation is named from this message while the Witness answers. It is
  // waited for before the stream closes, so the history the browser reads next already has it.
  const naming = writer?.keepsConversation
    ? writer.name(() => titleFor(text)).catch((error) => logFailure("naming a conversation", error))
    : null;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let open = true;
      const emit = (event: UiEvent) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        } catch {
          open = false; // the browser left; keep finishing the turn so no tool call is left unanswered
        }
      };
      try {
        const turn = runTurn(sessionId, text, counted, (earlier) => tellBegun(earlier === 0));
        for await (const event of writer ? recordTurn(text, turn, writer) : turn) emit(event);
      } catch (error) {
        // Never log the person's message: only the error itself.
        console.error("turn failed:", (error as Error).message);
        // A session deleted since, for example from another device, will never answer again.
        if ((error as { status?: unknown }).status === 404) {
          emit({ type: "error", ended: true, message: "Ta rozmowa została usunięta. Możesz zacząć nową." });
        } else {
          emit({ type: "error", message: "Coś przerwało rozmowę. Spróbuj napisać jeszcze raz." });
        }
      } finally {
        tellBegun(false); // when the message never reached the agent; otherwise it has been told already
        await naming;
        if (open) controller.close();
      }
    },
    cancel() {
      // The browser closed the connection. The generator keeps running until the turn ends.
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
      "X-Teardrop-Saved": writer?.keepsConversation ? "1" : "0",
      ...(writer?.conversationId ? { "X-Teardrop-Conversation": writer.conversationId } : {}),
    },
  });
}
