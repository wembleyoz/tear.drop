import type { Metadata, Viewport } from "next";
import { Frank_Ruhl_Libre, Marcellus, Ysabeau } from "next/font/google";
import "./globals.css";
import ServiceWorker from "./service-worker";
import Shell from "./shell";

// Two faces that stand between sans and serif: Marcellus, with its softly flared Roman capitals,
// for titles, and Ysabeau, a sans drawn on Garamond's French proportions, for everything else.
// Frank Ruhl Libre carries the Hebrew letters on the cards. next/font serves them from this site,
// so visitors' browsers make no requests to Google.
const display = Marcellus({ variable: "--font-marcellus", subsets: ["latin", "latin-ext"], weight: "400" });
const text = Ysabeau({ variable: "--font-ysabeau", subsets: ["latin", "latin-ext"], style: ["normal", "italic"] });
const hebrew = Frank_Ruhl_Libre({ variable: "--font-frank-ruhl", subsets: ["hebrew"], weight: "400" });

const description = "Kontemplacyjna rozmowa z kartami Teardrop. Łza, która nie płynie z bólu, a z rozpoznania prawdy.";
// The picture a shared link shows: public/og.jpg, a lighter 1200 x 630 copy of public/og.png, cut to the Open Graph shape.
const preview = { url: "/og.jpg", width: 1200, height: 630, alt: "Teardrop: złota kropla na fioletowym tle" };

export const metadata: Metadata = {
  metadataBase: new URL("https://teardrop-liart.vercel.app"),
  title: "Teardrop · Świadek",
  description,
  openGraph: { type: "website", locale: "pl_PL", siteName: "Teardrop", title: "Teardrop", description, images: [preview] },
  twitter: { card: "summary_large_image", title: "Teardrop", description, images: [preview] },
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
      </body>
    </html>
  );
}
