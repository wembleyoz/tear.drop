import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ABOUT, DESCRIPTION, ESSENCE, SITE_URL } from "@/lib/site";
import { CHAT_PATH } from "./card-links";
import Drop from "./drop";
import TodaysCard from "./rozmowa/todays-card";

// The front page: Teardrop's essence, told mostly in the manifest's own words, today's card and an easy
// way into a conversation. It names no Christian examples: people find where it leads on their own.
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
  { label: "Przychodzisz", text: "z tym, co niesiesz. Wystarczy jedno zdanie albo nic." },
  {
    label: "Karta",
    text: "losuje aplikacja, nie ty. Karta nie mówi, co się stanie. Pyta, co już wiesz, a czego jeszcze nie przyjmujesz.",
  },
  {
    label: "Łza",
    text: "to jedno zdanie, w którym nazywasz to, co dostrzegasz. Zostaje przy karcie.",
  },
];

export default function Landing() {
  return (
    <main className="land">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <section className="land-hero">
        <Drop />
        <h1>{ESSENCE}</h1>
        <p className="land-lead">
          Teardrop to kontemplacyjna talia 74 kart. Przy karcie rozmawiasz ze Świadkiem, który nie mówi, kim jesteś.
          Pomaga ci to zobaczyć.
        </p>
        <div className="land-actions">
          <Link href={CHAT_PATH} className="talk">Porozmawiaj ze Świadkiem</Link>
        </div>
        <Suspense fallback={null}>
          <TodaysCard away />
        </Suspense>
      </section>

      <div className="thread" aria-hidden="true" />

      <section className="land-section" aria-labelledby="land-tear">
        <h2 id="land-tear" className="land-label">Łza, która widzi</h2>
        <p className="land-say">Są łzy, które zamykają oczy, i łzy, które je otwierają.</p>
        <p>
          Pierwsze płyną z bólu, który nie znalazł jeszcze imienia. Drugie przychodzą w chwili, gdy prawda staje tak
          blisko, że nie da się jej już nie widzieć.
        </p>
        <p>Teardrop jest o tej drugiej łzie.</p>
      </section>

      <div className="thread" aria-hidden="true" />

      <section className="land-section" aria-labelledby="land-way">
        <h2 id="land-way" className="land-label">Jak to wygląda</h2>
        <ol className="land-steps">
          {STEPS.map((step) => (
            <li key={step.label}>
              <span className="who">{step.label}</span> {step.text}
            </li>
          ))}
        </ol>
        <p className="land-say">Teardrop nie przepowiada przyszłości. Teardrop pomaga zobaczyć teraźniejszość.</p>
        <p>
          <Link href="/talia">Talia</Link> · <Link href="/dni">Karty dni</Link>
        </p>
      </section>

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
          Świadek to sztuczna inteligencja, a nie człowiek. W kryzysie: <span className="nowrap">116 123</span> albo 112.
        </p>
      </section>
    </main>
  );
}
