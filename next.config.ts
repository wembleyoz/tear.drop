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
  // The calendar of day cards moved from /dni to /karta-dnia on 2026-12-08, the exercises from
  // /cwiczenia to /trening on 2026-12-26; old links keep working.
  async redirects() {
    return [
      { source: "/dni", destination: "/karta-dnia", permanent: true },
      { source: "/cwiczenia", destination: "/trening", permanent: true },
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
