// Deleting one agent session at Anthropic. Deletion is permanent: the transcript, its events and
// its files. A running session cannot be deleted, so it is interrupted first.

export type SessionsApi = {
  remove(id: string): Promise<unknown>;
  status(id: string): Promise<string>;
  interrupt(id: string): Promise<unknown>;
};

const isGone = (error: unknown) => (error as { status?: unknown } | null)?.status === 404;
const isBusy = (status: string) => status === "running" || status === "rescheduling";

/** Returns once the session is gone, including when it already was. Throws if it is still there. */
export async function removeSession(api: SessionsApi, id: string, { pauseMs = 500, tries = 16 } = {}): Promise<void> {
  try {
    try {
      await api.remove(id);
    } catch (error) {
      if (isGone(error) || !isBusy(await api.status(id))) throw error;
      await api.interrupt(id);
      for (let i = 0; i < tries && isBusy(await api.status(id)); i++) {
        await new Promise((resolve) => setTimeout(resolve, pauseMs));
      }
      await api.remove(id);
    }
  } catch (error) {
    if (!isGone(error)) throw error;
  }
}
