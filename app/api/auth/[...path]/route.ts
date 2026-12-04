// /api/auth/*: proxy to Neon Auth. Only the calls this app makes are let through: sign-in with a
// code sent by e-mail, reading the session and signing out. Passwords, social sign-in and the rest
// of the auth API are not reachable from this site.

import { auth } from "@/lib/auth/server";
import { jsonError, sameOrigin } from "@/lib/guard";

const READS = new Set(["get-session"]);
const WRITES = new Set(["email-otp/send-verification-otp", "sign-in/email-otp", "sign-out"]);

type Context = { params: Promise<{ path: string[] }> };

export async function GET(request: Request, context: Context) {
  const { path } = await context.params;
  if (!READS.has(path.join("/"))) return jsonError(404, "Nie ma takiego adresu.");
  return auth().handler().GET(request, context);
}

export async function POST(request: Request, context: Context) {
  const { path } = await context.params;
  if (!WRITES.has(path.join("/"))) return jsonError(404, "Nie ma takiego adresu.");
  if (!sameOrigin(request)) return jsonError(403, "Niedozwolone źródło żądania.");
  return auth().handler().POST(request, context);
}
