import type { Metadata, Viewport } from "next";
import { Frank_Ruhl_Libre, Marcellus, Ysabeau } from "next/font/google";
import { DESCRIPTION, OPEN_GRAPH, PREVIEW_IMAGE, PREVIEW_TITLE, SITE_URL, TITLE } from "@/lib/site";
import "./globals.css";
import ForgetGoogle from "./forget-google";
import ServiceWorker from "./service-worker";
import Shell from "./shell";
import VisitCounter from "./visit-counter";

// Two faces that stand between sans and serif: Marcellus, with its softly flared Roman capitals,
// for titles, and Ysabeau, a sans drawn on Garamond's French proportions, for everything else.
// Frank Ruhl Libre carries the Hebrew letters on the cards. next/font serves them from this site,
// so visitors' browsers make no requests to Google.
const display = Marcellus({ variable: "--font-marcellus", subsets: ["latin", "latin-ext"], weight: "400" });
const text = Ysabeau({ variable: "--font-ysabeau", subsets: ["latin", "latin-ext"], style: ["normal", "italic"] });
const hebrew = Frank_Ruhl_Libre({ variable: "--font-frank-ruhl", subsets: ["hebrew"], weight: "400" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // A page names itself ("Talia") and the site name follows: "Talia · Teardrop".
  title: { default: TITLE, template: "%s · Teardrop" },
  description: DESCRIPTION,
  openGraph: OPEN_GRAPH,
  twitter: { card: "summary_large_image", title: PREVIEW_TITLE, description: DESCRIPTION, images: [PREVIEW_IMAGE] },
  // For AI assistants that read this page: instructions for holding the conversation themselves.
  alternates: { types: { "text/plain": "/llms.txt" } },
  applicationName: "Teardrop",
  // On an iPhone, "Add to Home Screen" opens it full screen under this name. "default" so the
  // status bar can take the page's colour (themeColor below) instead of a black band over pearl;
  // to be checked on the author's iPhone in both themes (2026-12-16), "black" if night turns white.
  appleWebApp: { capable: true, title: "Teardrop", statusBarStyle: "default" },
};

// The browser's bar takes the page's colour: night, or pearl when the device is set to light.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f5f9" },
    { media: "(prefers-color-scheme: dark)", color: "#100e18" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl" className={`${display.variable} ${text.variable} ${hebrew.variable}`}>
      <body>
        <Shell>{children}</Shell>
        <ServiceWorker />
        <VisitCounter />
        <ForgetGoogle />
      </body>
    </html>
  );
}
