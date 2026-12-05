// POST /api/turn { token, text }: sends one message to the Witness and streams the reply back
// as Server-Sent Events (see UiEvent in lib/witness.ts). With { token, keep } instead, the person keeps
// one of their own messages in this conversation as a tear: the tear comes first, then the Witness's
// answer to it. For a signed-in person who agreed to saving,
// the turn is saved on the way, and the X-Teardrop-Saved header says so. Of a conversation that is
// not on the account, only the tears are saved, each one's event says so.

import { config } from "@/lib/config";
import { jsonError, sameOrigin } from "@/lib/guard";
import { recordTurn } from "@/lib/record";
import { writerFor } from "@/lib/saving";
import { titleFor } from "@/lib/title";
import { logFailure } from "@/lib/log";
import { sessionFromToken } from "@/lib/token";
import { keepTear, runTurn, type UiEvent } from "@/lib/witness";

// A turn with a card draw and a tool round trip usually takes 5 to 20 seconds.
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!config.chatEnabled()) return jsonError(503, "Rozmowa ze Świadkiem jest teraz wyłączona.");
  if (!sameOrigin(request)) return jsonError(403, "Niedozwolone źródło żądania.");

  let body: { token?: unknown; text?: unknown; keep?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Nieprawidłowe żądanie.");
  }
  const sessionId = sessionFromToken(body.token);
  if (!sessionId) return jsonError(401, "Nieznana rozmowa. Zacznij nową.");
  const keeping = typeof body.keep === "string";
  const text = String((keeping ? body.keep : body.text) ?? "").trim();
  if (!text) return jsonError(400, "Pusta wiadomość.");
  if (text.length > config.maxMessageChars()) {
    return jsonError(413, `Wiadomość jest za długa (najwyżej ${config.maxMessageChars()} znaków).`);
  }

  // A tear is what the server made: only a message the person really wrote here can become one.
  let kept: AsyncGenerator<UiEvent> | null = null;
  if (keeping) {
    try {
      kept = await keepTear(sessionId, text);
    } catch (error) {
      console.error("keeping a tear failed:", (error as Error).message);
      return jsonError(502, "Nie udało się zachować łzy. Spróbuj jeszcze raz.");
    }
    if (!kept) return jsonError(409, "Tego zdania nie da się już zachować jako łzy.");
  }

  const writer = await writerFor(sessionId);
  // An untitled saved conversation is named from this message while the Witness answers. It is
  // waited for before the stream closes, so the history the browser reads next already has it.
  const naming = writer?.keepsConversation && !keeping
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
        const turn = kept ?? runTurn(sessionId, text);
        for await (const event of writer ? recordTurn(keeping ? null : text, turn, writer) : turn) emit(event);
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
    },
  });
}
