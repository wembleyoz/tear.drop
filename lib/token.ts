// A session token binds a Managed Agents session id to this server with an HMAC signature.
// The browser holds the token, not a bare session id, so nobody can post into a session they
// did not start here, and the server needs no database to check it.

import { createHmac, timingSafeEqual } from "node:crypto";
import { config } from "./config";

const sign = (sessionId: string) =>
  createHmac("sha256", config.sessionSecret()).update(sessionId).digest("base64url");

export const tokenFor = (sessionId: string) => `${sessionId}.${sign(sessionId)}`;

/** Returns the session id, or null if the token was not issued by this server. */
export function sessionFromToken(token: unknown): string | null {
  if (typeof token !== "string") return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const sessionId = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(sign(sessionId));
  return given.length === expected.length && timingSafeEqual(given, expected) ? sessionId : null;
}
