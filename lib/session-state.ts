// Whether an earlier agent session can take another message. It only reads, so asking costs nothing.

export type SessionReader = {
  status(id: string): Promise<string>;
  /** Why the session last went idle, or undefined if it never ran. */
  lastStop(id: string): Promise<string | undefined>;
  /** How many messages the person has sent, counted up to the cap. */
  userMessages(id: string, cap: number): Promise<number>;
};

export type SessionState = "open" | "finished" | "gone";

/** An idle session takes no new message after these: its budget is spent, or a turn was cut off
 *  while the agent was still waiting for an answer from this app. */
const CLOSED = new Set(["budget_reached", "requires_action"]);

export async function sessionState(api: SessionReader, id: string, maxTurns: number): Promise<SessionState> {
  try {
    const status = await api.status(id);
    if (status === "terminated") return "finished";
    if (status === "idle" && CLOSED.has((await api.lastStop(id)) ?? "")) return "finished";
    return (await api.userMessages(id, maxTurns)) >= maxTurns ? "finished" : "open";
  } catch (error) {
    if ((error as { status?: unknown } | null)?.status === 404) return "gone";
    throw error;
  }
}
