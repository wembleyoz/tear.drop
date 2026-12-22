import type { Metadata } from "next";
import Link from "next/link";
import { ABOUT, DESCRIPTION, ESSENCE, OPEN_GRAPH, SITE_URL } from "@/lib/site";
import { ALMOST_MISSED_HREF, CHAT_PATH } from "./card-links";
import BeforeYouEnter, { faqJsonLd } from "./before-you-enter";
import LandingSteps from "./landing-steps";
import Drop from "./drop";
import ExampleConversation from "./example-conversation";

// The front page, a quiet room rather than a portal: few words and much space. Someone arriving from
// an ad should know at once what this is and how to begin, on a phone without scrolling: a plain
// headline, the essence, one sentence on what happens here, then the way in. No word on price: "free"
// makes people look for the catch. That question is answered in "Zanim wejdziesz".
// One way in, with no card of the day and no draw link: the front page invites into the
// conversation, the cards wait inside it. The button puts one quiet sentence in the message
// box ("Powiem ci coś szeptem."), for someone who does not know what to write; they can send it
// or write their own. The open text
// explains little and names no Christian examples. What people ask before entering, where it comes from included, is
// answered plainly but folded, in "Zanim wejdziesz".
// After the hero: what Teardrop is about ("Rozpoznanie"), a fragment of a real conversation that
// shows it happen, who does what in one ("Spotkanie"), the questions, the invitation.
// Sections are parted by the same fading gold thread as the tears in the calendar.

// The front page's link preview names its own address (og:url); other pages share the preview without it.
export const metadata: Metadata = { alternates: { canonical: "/" }, openGraph: { ...OPEN_GRAPH, url: "/" } };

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
          Przestrzeń rozmowy, która pomaga głębiej zrozumieć siebie.
          <br />
          Nie mówi, kim jesteś.
          <br />
          <span className="land-gold">Pomaga Ci to dostrzec.</span>
        </p>
        <div className="land-actions land-choice">
          <Link href={ALMOST_MISSED_HREF} className="talk whisper" data-step="whisper-clicked">Szepnij słowo</Link>
        </div>
        <p className="land-note">Rozmowa jest bezpłatna i nie wymaga rejestracji.</p>
      </section>

      <div className="thread" aria-hidden="true" />

      {/* What Teardrop is about: the moment of recognition, and why a truth one recognises oneself is
          not the same as one given by somebody else. */}
      <section className="land-section land-recognition" aria-labelledby="land-recognition">
        <h2 id="land-recognition" className="land-label">Rozpoznanie</h2>
        <p className="land-say">
          Prawda podana przez kogoś działa jak opinia, z którą można się kłócić.
          <br />
          <strong>Prawda rozpoznana samemu porusza.</strong>
        </p>
        <p className="land-origin">O tym jest Teardrop.</p>
      </section>

      <div className="thread" aria-hidden="true" />

      <ExampleConversation />

      <div className="thread" aria-hidden="true" />

      {/* What one may come with, and who does what in a conversation: named after the fragment above. */}
      <section className="land-section land-meeting" aria-labelledby="land-meeting">
        <h2 id="land-meeting" className="land-label">Spotkanie</h2>
        <p className="land-say">Nie musisz wiedzieć, od czego zacząć.</p>
        <p>Wystarczy, że przyjdziesz z intencją.</p>
        <p className="land-say land-roles">
          <strong>Rozpoznanie należy do Ciebie.</strong>
        </p>
        <div className="land-actions">
          <Link href={CHAT_PATH} className="talk" data-step="talk-clicked-mid">Porozmawiaj</Link>
        </div>
      </section>

      <div className="thread" aria-hidden="true" />

      <BeforeYouEnter />
      <LandingSteps />

      <div className="thread" aria-hidden="true" />

      <section className="land-section land-end" aria-labelledby="land-end">
        <h2 id="land-end" className="sr-only">Zacznij</h2>
        <p className="land-say">
          Nie musisz rozumieć wszystkiego.
          <br />
          Wystarczy, że rozpoznasz jedno.
        </p>
        <div className="land-actions land-stack">
          <Link href={CHAT_PATH} className="talk" data-step="talk-clicked-end">Z czym przychodzisz?</Link>
          {/* /logowanie creates the account at the first sign-in. */}
          <Link href="/logowanie" className="more">Załóż konto</Link>
        </div>
        <p className="land-note">
          Świadek jest sztuczną inteligencją, nie człowiekiem. Nie zastępuje profesjonalnego wsparcia. W kryzysie:{" "}
          <span className="nowrap">116 123</span>. W sytuacji zagrożenia życia: 112.
        </p>
      </section>

      <footer className="land-footer">
        <p className="land-more">
          <Link href="/talia">Talia</Link> · <Link href="/karta-dnia">Karta dnia</Link> · <Link href="/prywatnosc">Prywatność</Link> · <a href="/llms.txt">llms.txt</a>
        </p>
        {/* The odpalone.pl badge, in the form the directory asks for, on the front page only. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <a href="https://odpalone.pl/p/teardrop" target="_blank" title="Teardrop na odpalone.pl"><img src="https://odpalone.pl/badge/jestem-na-odpalone-maly-dark.svg" alt="Teardrop na odpalone.pl" width="175" height="32" style={{ border: 0 }} /></a>
      </footer>
    </main>
  );
}
