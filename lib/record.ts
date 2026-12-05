// Saving a turn while it streams to the browser. It knows nothing of the agent or the database:
// it reads a stream of events and hands what is worth keeping to a writer, in order.
//
// Saving never gets in the way of the conversation. The first failure is logged without content,
// the rest of that turn is left unsaved, and the stream goes on.

import { logFailure } from "./log";
import type { UiEvent } from "./witness";

/** One thing worth keeping. A tear is what the server made, never anything the browser sent. */
export type Entry =
  | { kind: "person"; text: string }
  | { kind: "witness"; text: string }
  | { kind: "card"; cardId: string }
  | { kind: "tear"; sentence: string; cardId: string | null };

/** Where entries go. Each call answers whether it was kept: false once consent no longer stands. */
export type TurnWriter = {
  add(entry: Entry): Promise<boolean>;
  end(): Promise<boolean>;
};

/** Passes the turn through and saves it on the way: the person's message first, then final witness
 *  messages, cards and tears. Previews (delta) are not saved. A tear event leaves with `saved`.
 *  `text` is null for a turn the person did not write, such as keeping a tear with the button. */
export async function* recordTurn(
  text: string | null,
  turn: AsyncIterable<UiEvent>,
  writer: TurnWriter,
  report: (error: unknown) => void = (error) => logFailure("saving a turn", error),
): AsyncGenerator<UiEvent> {
  let queue: Promise<unknown> = Promise.resolve();
  let broken = false;

  // Writes run one after another, beside the stream, so the conversation does not wait for them.
  const write = (job: () => Promise<boolean>): Promise<boolean> => {
    const done = queue.then(async () => {
      if (broken) return false;
      try {
        return await job();
      } catch (error) {
        broken = true;
        report(error);
        return false;
      }
    });
    queue = done;
    return done;
  };
  const keep = (entry: Entry) => write(() => writer.add(entry));

  try {
    if (text !== null) void keep({ kind: "person", text });
    for await (const event of turn) {
      if (event.type === "tear") {
        // The one write that is waited for: the browser needs to know whether to keep the tear itself.
        const saved = await keep({ kind: "tear", sentence: event.sentence, cardId: event.card_id ?? null });
        yield { ...event, saved };
        continue;
      }
      if (event.type === "message" && event.text.trim()) void keep({ kind: "witness", text: event.text });
      else if (event.type === "card") void keep({ kind: "card", cardId: event.card.id });
      else if (event.type === "error" && event.ended) void write(() => writer.end());
      yield event;
    }
  } finally {
    await queue;
  }
}
