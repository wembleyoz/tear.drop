// Who is starting a conversation, as far as the per-visitor cap needs to know: a keyed hash of the IP
// address, so the database never holds the address itself and the hash means nothing without the
// server's secret.

import { createHmac } from "node:crypto";

/** The visitor's IP address as Vercel reports it. Vercel sets these headers itself, so a visitor cannot fake them there. */
export function ipOf(request: Request): string | null {
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || null;
}

export const visitorKey = (ip: string, secret: string) =>
  createHmac("sha256", secret).update(`session-starts:${ip}`).digest("base64url").slice(0, 32);

/** Whether this visitor has reached its own cap of new conversations. */
export const visitorFull = (starts: { hour: number; day: number }, caps: { hour: number; day: number }) =>
  starts.hour >= caps.hour || starts.day >= caps.day;
