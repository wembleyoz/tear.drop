// Whether this copy of the site keeps the daily counts. A local copy (npm run dev) reads the same
// production database through .env.local, so its test visits would be counted as real ones, as on
// 2026-12-13. From 2026-12-15 the check was VERCEL_ENV === "production", and production counted
// nothing until 2026-12-16; now a built site counts unless TEARDROP_COUNTS is "off" (set in a local
// .env.local after `next build`). `next dev` never counts. Previews have no database, so they cannot.

export const countsHere = (): boolean =>
  process.env.NODE_ENV === "production" && process.env.TEARDROP_COUNTS !== "off";
