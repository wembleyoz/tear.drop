import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The card pictures draw each card's illustration from public/, which a server function does not
  // carry unless told to.
  outputFileTracingIncludes: {
    "/card/[id]/image": ["./public/illustrations/*.svg"],
    "/card/today/image": ["./public/illustrations/*.svg"],
  },
  // The calendar of day cards moved from /dni to /karta-dnia on 2026-12-08; old links keep working.
  // Someone who clicks an ad (Meta adds fbclid to the address, campaigns add utm_source) comes
  // straight into the conversation: from the front page few found their way in. The query goes
  // along, so the campaign is still counted. Everyone else still sees the front page.
  async redirects() {
    return [
      { source: "/dni", destination: "/karta-dnia", permanent: true },
      { source: "/", has: [{ type: "query", key: "fbclid" }], destination: "/rozmowa", permanent: false },
      { source: "/", has: [{ type: "query", key: "utm_source" }], destination: "/rozmowa", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        // On every page and API answer. No other site may show Teardrop in a frame (a hidden frame
        // could trick someone into a click such as deleting the account), files are read only as the
        // type they are sent as, other sites learn only the origin a visitor came from, and the
        // browser features the site never uses stay off.
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        ],
      },
      {
        // The service worker must never be cached, so a new version reaches installed apps at once.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
