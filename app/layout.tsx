import type { Metadata, Viewport } from "next";
import { Frank_Ruhl_Libre, Marcellus, Ysabeau } from "next/font/google";
import { DESCRIPTION, SITE_URL, TITLE } from "@/lib/site";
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

// The picture a shared link shows: public/og.jpg, a lighter 1200 x 630 copy of public/og.png, cut to the Open Graph shape.
// The version in the address makes Facebook fetch a new picture instead of its cached one; raise it when og.jpg changes.
const preview = { url: "/og.jpg?v=2", width: 1200, height: 630, alt: "Teardrop, sztuka wejrzenia: kryształowa łza pełna światła obok spokojnej twarzy" };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // A page names itself ("Talia") and the site name follows: "Talia · Teardrop".
  title: { default: TITLE, template: "%s · Teardrop" },
  description: DESCRIPTION,
  openGraph: { type: "website", locale: "pl_PL", siteName: "Teardrop", title: TITLE, description: DESCRIPTION, images: [preview] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [preview] },
  // For AI assistants that read this page: instructions for holding the conversation themselves.
  alternates: { types: { "text/plain": "/llms.txt" } },
  applicationName: "Teardrop",
  // On an iPhone, "Add to Home Screen" opens it full screen under this name.
  appleWebApp: { capable: true, title: "Teardrop", statusBarStyle: "black" },
};

export const viewport: Viewport = { themeColor: "#100e18" };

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
