// Checks shared by the chat API routes.

/** Only this site's own pages may call the chat API (blocks other sites from spending its budget
 *  through a visitor's browser). Requests without an Origin header (curl, servers) are refused too. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const jsonError = (status: number, message: string) => Response.json({ error: message }, { status });

/** Headers for answers that hold one person's data. */
export const PRIVATE = { "Cache-Control": "private, no-store" };

export const signInFirst = () => jsonError(401, "Najpierw się zaloguj.");
export const foreignOrigin = () => jsonError(403, "To żądanie nie pochodzi z tej strony.");

/** Whether an id from the address bar has the shape of ours. Anything else cannot be anyone's. */
export const isId = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
