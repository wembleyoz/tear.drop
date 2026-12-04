import type { Metadata } from "next";
import Link from "next/link";
import { drawableCards } from "@/lib/deck";
import { ABOUT, DESCRIPTION, ESSENCE, SITE_URL } from "@/lib/site";
import Chat from "./chat";
import Drop from "./drop";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// For search engines: what this site is, said with the same essence as everywhere else.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Teardrop",
  url: SITE_URL,
  description: DESCRIPTION,
  abstract: ABOUT,
  slogan: ESSENCE,
  inLanguage: "pl-PL",
};

const cardTitles = Object.fromEntries(drawableCards.map((c) => [c.id, c.title]));

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Chat
        cardTitles={cardTitles}
        welcome={
          <section className="welcome">
            <Drop />
            <p className="essence">{ESSENCE}</p>
            <div className="divider" aria-hidden="true" />
            <p>Każda karta jest lustrem. Każde słowo — spotkaniem.</p>
            <p>Z czym przychodzisz?</p>
            <div className="divider short" aria-hidden="true" />
            <p className="honest">
              <Link href="/lzy">Twoje łzy</Link> · <Link href="/dni">Karty dni</Link>
            </p>
          </section>
        }
      />
    </>
  );
}
