import type { Metadata } from "next";
import Link from "next/link";
import { ABOUT, DESCRIPTION, ESSENCE, SITE_URL } from "@/lib/site";
import { CHAT_PATH } from "./card-links";
import BeforeYouEnter, { faqJsonLd } from "./before-you-enter";
import Drop from "./drop";

// The front page, a quiet room rather than a portal: few words and much space. Someone arriving from
// an ad should know at once what this is and how to begin, on a phone without scrolling: a plain
// headline, the essence, one sentence on what happens here, then the way in. No word on price: "free"
// makes people look for the catch. That question is answered in "Zanim wejdziesz".
// One way in only, with no card of the day and no draw link: the front page invites into the
// conversation, the cards wait inside it. The open text
// explains little and names no Christian examples. What people ask before entering, where it comes from included, is
// answered plainly but folded, in "Zanim wejdziesz".
// Sections are parted by the same fading gold thread as the tears in the calendar.

export const metadata: Metadata = { alternates: { canonical: "/" } };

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

export default function Landing() {
  return (
    <main className="land">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />

      <section className="land-hero">
        <Drop />
        <h1>Teardrop</h1>
        <p className="land-essence">{ESSENCE}</p>
        <p className="land-witness">
          Teardrop nie mówi, kim jesteś.
          <br />
          Pomaga Ci dostrzec siebie.
        </p>
        <p className="land-lead">
          Przestrzeń rozmowy i wejrzenia.
          <br />
          Towarzyszą jej 74 karty.
        </p>
        <div className="land-actions land-choice">
          <Link href={CHAT_PATH} className="talk whisper">Porozmawiaj</Link>
          <p className="land-hint">Bez zakładania konta</p>
        </div>
      </section>

      <div className="thread" aria-hidden="true" />

      <section className="land-section land-own" aria-labelledby="land-own">
        <h2 id="land-own" className="land-label">Rozpoznanie jest własne.</h2>
        <p className="land-say">
          Prawda podana przez kogoś działa jak opinia, z którą można się kłócić.
          <br />
          <strong>Prawda rozpoznana samemu porusza.</strong>
        </p>
      </section>

      <div className="thread" aria-hidden="true" />

      <BeforeYouEnter />

      <div className="thread" aria-hidden="true" />

      <section className="land-section land-end" aria-labelledby="land-end">
        <h2 id="land-end" className="sr-only">Zacznij</h2>
        <p className="land-say">
          Nie musisz rozumieć wszystkiego.
          <br />
          Wystarczy, że rozpoznasz jedno.
        </p>
        <div className="land-actions">
          <Link href={CHAT_PATH} className="talk">Z czym przychodzisz?</Link>
        </div>
        <p className="land-note">
          Świadek jest sztuczną inteligencją, nie człowiekiem. Nie zastępuje profesjonalnego wsparcia. W kryzysie:{" "}
          <span className="nowrap">116 123</span>. W sytuacji zagrożenia życia: 112.
        </p>
      </section>

      <footer className="land-footer">
        <p className="land-more">
          <Link href="/talia">Talia</Link> · <Link href="/dni">Karty dni</Link>
        </p>
        {/* The odpalone.pl badge, in the form the directory asks for, on the front page only. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <a href="https://odpalone.pl/p/teardrop" target="_blank" title="Teardrop na odpalone.pl"><img src="https://odpalone.pl/badge/jestem-na-odpalone-maly-dark.svg" alt="Teardrop na odpalone.pl" width="175" height="32" style={{ border: 0 }} /></a>
      </footer>
    </main>
  );
}
