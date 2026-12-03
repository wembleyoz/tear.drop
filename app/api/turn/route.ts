// POST /api/turn { token, text }: sends one message to the Witness and streams the reply back
// as Server-Sent Events (see UiEvent in lib/witness.ts).

import { config } from "@/lib/config";
import { jsonError, sameOrigin } from "@/lib/guard";
import { sessionFromToken } from "@/lib/token";
import { runTurn, type UiEvent } from "@/lib/witness";

// A turn with a card draw and a tool round trip usually takes 5 to 20 seconds.
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!config.chatEnabled()) return jsonError(503, "Rozmowa ze Świadkiem jest teraz wyłączona.");
  if (!sameOrigin(request)) return jsonError(403, "Niedozwolone źródło żądania.");

  let body: { token?: unknown; text?: unknown };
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
        for await (const event of runTurn(sessionId, text)) emit(event);
      } catch (error) {
        // Never log the person's message: only the error itself.
        console.error("turn failed:", (error as Error).message);
        emit({ type: "error", message: "Coś przerwało rozmowę. Spróbuj napisać jeszcze raz." });
      } finally {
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
    },
  });
}
