import type { MetadataRoute } from "next";

// Makes Teardrop installable on a phone's home screen, where it opens full screen like an app.

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Teardrop",
    short_name: "Teardrop",
    description: "Kontemplacyjna rozmowa z kartami Teardrop. Łza, która nie płynie z bólu, tylko z rozpoznania prawdy.",
    lang: "pl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#100e18",
    theme_color: "#100e18",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // The drop sits well inside the safe circle, so the same art works under any mask.
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "Karty dni", url: "/dni", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] }],
  };
}
