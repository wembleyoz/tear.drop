import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ABOUT, DESCRIPTION, ESSENCE, SITE_URL } from "@/lib/site";
import { CHAT_PATH, DRAW_HREF } from "./card-links";
import BeforeYouEnter, { faqJsonLd } from "./before-you-enter";
import Drop from "./drop";
import TodaysCard from "./rozmowa/todays-card";

// The front page, a quiet room rather than a portal: few words, much space, today's card as a single
// precious object. Its open text explains little and names no Christian examples. What people ask
// before entering, where it comes from included, is answered plainly but folded, in "Zanim wejdziesz".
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

const STEPS = [
  { label: "Słowo.", text: "Przychodzisz z tym, co niesiesz. Nie musisz tego jeszcze rozumieć." },
  { label: "Karta.", text: "Nie wybierasz jej. Zostaje wylosowana, by otworzyć przestrzeń rozmowy." },
  { label: "Świadek.", text: "Towarzyszy Ci w rozmowie. Nie narzuca znaczenia." },
  { label: "Łza.", text: "Jedno zdanie, w którym nazywasz to, co dostrzegasz." },
];

export default function Landing() {
  return (
    <main className="land">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />

      <section className="land-hero">
        <Drop />
        <h1>Teardrop</h1>
        <p className="land-essence">{ESSENCE}</p>
        <p className="land-lead">74 karty. Przestrzeń rozmowy i wejrzenia.</p>
        <p className="land-witness">
          Świadek nie mówi, kim jesteś.
          <br />
          Pomaga Ci dostrzec siebie.
        </p>
        <div className="land-actions land-choice">
          <Link href={CHAT_PATH} className="talk">Przemów</Link>
          <Link href={DRAW_HREF} className="more">lub niech karta Cię wybierze.</Link>
        </div>
        <Suspense fallback={null}>
          <TodaysCard away />
        </Suspense>
      </section>

      <div className="thread" aria-hidden="true" />

      <section className="land-section" aria-labelledby="land-tear">
        <h2 id="land-tear" className="land-label">Łza, która widzi</h2>
        <p className="land-say">Nie każda łza rodzi się z bólu.</p>
        <p>Niektóre przychodzą, gdy coś, co od dawna było blisko, staje się wreszcie widoczne.</p>
        <p>Teardrop jest o tej chwili.</p>
      </section>

      <div className="thread" aria-hidden="true" />

      <section className="land-section" aria-labelledby="land-way">
        <h2 id="land-way" className="land-label">Sztuka wejrzenia</h2>
        <ol className="land-steps">
          {STEPS.map((step) => (
            <li key={step.label}>
              <span className="who">{step.label}</span> {step.text}
            </li>
          ))}
        </ol>
        <p className="land-say">
          Nie przepowiednia.
          <br />
          Nie wyrocznia.
          <br />
          Spotkanie z teraźniejszością.
        </p>
        <p>
          <Link href="/talia">Talia</Link> · <Link href="/dni">Karty dni</Link>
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
        {/* The odpalone.pl badge, in the form the directory asks for, on the front page only. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <a href="https://odpalone.pl/p/teardrop" target="_blank" title="Teardrop na odpalone.pl"><img src="https://odpalone.pl/badge/jestem-na-odpalone-maly-dark.svg" alt="Teardrop na odpalone.pl" width="175" height="32" style={{ border: 0 }} /></a>
      </footer>
    </main>
  );
}
