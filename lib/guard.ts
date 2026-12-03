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
