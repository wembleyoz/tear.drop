import type { Metadata, Viewport } from "next";
import { Cinzel, EB_Garamond } from "next/font/google";
import "./globals.css";

// Fonts from the deck's typography (data/deck.json). next/font serves them from this site,
// so visitors' browsers make no requests to Google.
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin", "latin-ext"], weight: ["400", "600"] });
const garamond = EB_Garamond({
  variable: "--font-garamond",
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Teardrop · Świadek",
  description: "Kontemplacyjna rozmowa z kartami Teardrop. Łza, która nie płynie z bólu, tylko z rozpoznania prawdy.",
  // For AI assistants that read this page: instructions for holding the conversation themselves.
  alternates: { types: { "text/plain": "/llms.txt" } },
};

export const viewport: Viewport = { themeColor: "#111111" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl" className={`${cinzel.variable} ${garamond.variable}`}>
      <body>{children}</body>
    </html>
  );
}
