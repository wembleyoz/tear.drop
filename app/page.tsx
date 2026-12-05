import type { Metadata } from "next";
import Link from "next/link";
import { ABOUT, DESCRIPTION, ESSENCE, SITE_URL } from "@/lib/site";
import { CHAT_PATH } from "./card-links";
import Drop from "./drop";

// The front page: Teardrop's essence, told mostly in the manifest's own words, and an easy way into
// a conversation. Sections are parted by the same fading gold thread as the tears in the calendar.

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

const GOSPEL_TEARS = [
  {
    who: "Maria Magdalena",
    ref: "J 20,11-16",
    text: "płacze przy pustym grobie i nie poznaje Tego, który do niej mówi. Rozpoznaje Go dopiero wtedy, gdy słyszy swoje imię.",
  },
  { who: "Piotr", ref: "Łk 22,61-62", text: "słyszy koguta, napotyka spojrzenie Jezusa i gorzko płacze." },
  {
    who: "Kobieta w domu faryzeusza",
    ref: "Łk 7,38",
    text: "obmywa łzami stopy Jezusa. Jej łzy są wyznaniem: wie, przy Kim stoi.",
  },
  { who: "Jezus zapłakał", ref: "J 11,35", text: "przy grobie Łazarza. Bóg też zna łzę, która widzi." },
];

const STEPS = [
  { label: "Przychodzisz", text: "z tym, co niesiesz. Wystarczy jedno zdanie albo nic." },
  {
    label: "Karta",
    text: "losuje aplikacja, nie ty. Karta nie mówi, co się stanie. Pyta, co już wiesz, a czego jeszcze nie przyjmujesz.",
  },
  {
    label: "Łza",
    text: "to jedno zdanie, w którym nazywasz to, co dostrzegasz. Zostaje przy karcie, a z nim słowo z Ewangelii.",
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
          Teardrop to kontemplacyjna talia 74 kart zakorzeniona w mistyce chrześcijańskiej. Przy karcie rozmawiasz ze
          Świadkiem, który nie mówi, kim jesteś. Pomaga ci to zobaczyć.
        </p>
        <div className="land-actions">
          <Link href={CHAT_PATH} className="talk">Porozmawiaj ze Świadkiem</Link>
          <Link href="/dni" className="more">Karta dnia</Link>
        </div>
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

      <section className="land-section" aria-labelledby="land-gospel">
        <h2 id="land-gospel" className="land-label">Łzy z Ewangelii</h2>
        <p>Teardrop nie wymyśla tej łzy. Ona jest w Ewangelii od początku.</p>
        <ul className="land-tears">
          {GOSPEL_TEARS.map((tear) => (
            <li key={tear.ref}>
              <span className="who">{tear.who}</span> {tear.text} <span className="ref">({tear.ref})</span>
            </li>
          ))}
        </ul>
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
