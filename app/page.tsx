import type { Metadata } from "next";
import Link from "next/link";
import { ABOUT, DESCRIPTION, ESSENCE, SITE_URL } from "@/lib/site";
import { ALMOST_MISSED_HREF, CHAT_PATH } from "./card-links";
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
// After the hero: where Teardrop comes from ("Rozpoznanie"), what a conversation is like
// ("Spotkanie"), the questions, the invitation.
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
        <div className="land-actions land-choice">
          <Link href={ALMOST_MISSED_HREF} className="talk whisper">Zobacz, co Ci prawie umknęło</Link>
        </div>
      </section>

      <div className="thread" aria-hidden="true" />

      {/* Where Teardrop comes from: the moment of recognition, which may come with silence, trembling
          or a tear. None of them is asked of the person, nor promised. */}
      <section className="land-section land-recognition" aria-labelledby="land-recognition">
        <h2 id="land-recognition" className="land-label">Rozpoznanie</h2>
        <p className="land-say">
          Są rzeczy, które wiemy od lat. A jednak dopiero pewnego dnia naprawdę je rozumiemy.
        </p>
        <p>Czasem takiej chwili towarzyszy cisza. Czasem drżenie. Czasem łza.</p>
        <p>
          Nie dlatego, że dowiadujemy się czegoś nowego, ale dlatego, że zaczynamy inaczej rozumieć własne
          doświadczenie.
        </p>
        <p className="land-origin">Z fascynacji tą chwilą powstał Teardrop.</p>
      </section>

      <div className="thread" aria-hidden="true" />

      {/* What a conversation is like, shown once and still: one question and the Witness's answer. The
          answer is a real one, given by the Witness to this question in a test conversation, never a
          person's private conversation. No typing animation, no simulated chat. */}
      <section className="land-section land-meeting" aria-labelledby="land-meeting">
        <h2 id="land-meeting" className="land-label">Spotkanie</h2>
        <p className="land-say">Nie musisz wiedzieć, od czego zacząć.</p>
        <p>Możesz przyjść z myślą, pytaniem, radością, wątpliwością albo zwykłą ciekawością.</p>
        <figure className="land-example">
          <div className="msg person">
            <span>Co jest we mnie prawdziwe?</span>
          </div>
          <div className="msg witness">
            Tego nie wiem za ciebie. Co w tobie przychodzi najpierw, gdy pytasz o to, co prawdziwe?
          </div>
          <figcaption>Przykładowa rozmowa</figcaption>
        </figure>
        <p className="land-say land-roles">
          Karta otwiera pytanie.
          <br />
          Świadek towarzyszy.
          <br />
          <strong>Rozpoznanie należy do Ciebie.</strong>
        </p>
        <div className="land-actions">
          <Link href={CHAT_PATH} className="talk">Porozmawiaj</Link>
        </div>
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
        <div className="land-actions land-stack">
          <Link href={CHAT_PATH} className="talk">Z czym przychodzisz?</Link>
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
          <Link href="/talia">Talia</Link> · <Link href="/karta-dnia">Karta dnia</Link> · <Link href="/prywatnosc">Prywatność</Link>
        </p>
        {/* The odpalone.pl badge, in the form the directory asks for, on the front page only. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <a href="https://odpalone.pl/p/teardrop" target="_blank" title="Teardrop na odpalone.pl"><img src="https://odpalone.pl/badge/jestem-na-odpalone-maly-dark.svg" alt="Teardrop na odpalone.pl" width="175" height="32" style={{ border: 0 }} /></a>
      </footer>
    </main>
  );
}
