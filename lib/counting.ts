// Whether this copy of the site keeps the daily counts. A local copy (npm run dev) reads the same
// production database through .env.local, so its test visits would be counted as real ones, as on
// 2026-12-13. Only production counts; previews and local copies leave the counts alone.

export const countsHere = (): boolean => process.env.VERCEL_ENV === "production";
