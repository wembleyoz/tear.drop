import type { MetadataRoute } from "next";
import { DESCRIPTION } from "@/lib/site";

// Makes Teardrop installable on a phone's home screen, where it opens full screen like an app.

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Teardrop",
    short_name: "Teardrop",
    description: DESCRIPTION,
    lang: "pl",
    start_url: "/rozmowa",
    scope: "/",
    display: "standalone",
    background_color: "#100e18",
    theme_color: "#100e18",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // The tall drop would touch the edge under a round mask, so the maskable icon has more dark
      // space around it and keeps the whole drop inside the safe circle.
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "Karta dnia", url: "/karta-dnia", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] }],
  };
}
