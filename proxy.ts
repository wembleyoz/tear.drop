// The front page is for those who do not know Teardrop yet. Someone signed in has come back, so the
// home address takes them straight to the conversation, as the installed app does.
//
// Only the presence of the sign-in cookie is checked: no request to the auth server, and the front
// page stays static for everyone else. A cookie left after the session ended leads to /rozmowa too,
// which works without an account.

import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  // The query goes along, so a campaign tag in the address is not lost on the way.
  return NextResponse.redirect(new URL(`/rozmowa${request.nextUrl.search}`, request.url));
}

export const config = {
  matcher: [{ source: "/", has: [{ type: "cookie", key: "__Secure-neon-auth.session_token" }] }],
};
