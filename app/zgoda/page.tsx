// The consent screen, shown after sign-in. Changing what a person agrees to here means raising
// CONSENT_VERSION in lib/consent.ts.

import type { Metadata } from "next";
import Link from "next/link";
import ConsentForm from "./consent-form";

export const metadata: Metadata = { title: "Zapis rozmów i łez", robots: { index: false } };

export default function ConsentPage() {
  return (
    <main className="page">
      <h1>Zapis rozmów i łez</h1>
      <div className="divider short" aria-hidden="true" />
      <div className="prose">
        <p>
          Możesz zachować swoje rozmowy i łzy na koncie. Potrzebna jest na to wyraźna zgoda, bo bywają w nich rzeczy
          bardzo osobiste, na przykład o wierze albo o zdrowiu psychicznym.
        </p>

        <h3>Co będzie zapisywane</h3>
        <p>
          Twoje wiadomości, odpowiedzi Świadka, wylosowane karty i łzy, razem z datami. Zapis obejmuje rozmowy
          rozpoczęte po jego włączeniu. Łzy, które są już w tej przeglądarce, trafią na konto tylko wtedy, gdy o to
          poprosisz.
        </p>

        <h3>Gdzie</h3>
        <p>
          W bazie danych Neon w Unii Europejskiej (Frankfurt). Treść rozmów i zdania łez są szyfrowane przed zapisem.
          Dane porządkowe, na przykład daty i to, z której karty jest łza, nie są szyfrowane.
        </p>

        <h3>Kto ma techniczny dostęp</h3>
        <ul>
          <li>Osoba prowadząca tę stronę. Ma bazę i klucz, więc technicznie może odczytać treść.</li>
          <li>Neon, który przechowuje bazę. Treść rozmów i łez dostaje już zaszyfrowaną.</li>
          <li>Vercel, na którym działa strona. Treść przechodzi przez jego serwery.</li>
          <li>
            Anthropic, którego model Claude prowadzi rozmowę, także poza Unią. Anthropic ma własny zapis każdej
            rozmowy, także bez tej zgody.
          </li>
        </ul>

        <h3>Jak to usunąć</h3>
        <p>
          Pojedyncze łzy i rozmowy usuniesz na stronach „Twoje łzy” i „Rozmowy”. W ustawieniach możesz w każdej chwili
          wycofać zgodę albo usunąć konto. Usunięcie rozmowy, wycofanie zgody i usunięcie konta kasują dane z bazy i
          zlecają usunięcie zapisu tych rozmów po stronie Anthropic. Usunięcie samej łzy kasuje ją z bazy, ale nie z
          zapisu rozmowy u Anthropic.
        </p>

        <h3>Bez zapisu</h3>
        <p>Rozmowa działa także bez tej zgody i bez konta. Wtedy nic z niej nie trafia do bazy.</p>

        <p>
          <Link href="/prywatnosc">Polityka prywatności (szkic)</Link>
        </p>
      </div>
      <ConsentForm />
    </main>
  );
}
