import type { Metadata } from "next";
import Link from "next/link";
import { cards } from "@/lib/deck";
import Tears from "./tears";

export const metadata: Metadata = { title: "Twoje łzy", robots: { index: false } };

// The Light of each card, shown here under the tears wept at it: first the person's own words, then
// what the card holds. The chat itself keeps it with the Witness.
const lights = Object.fromEntries(cards.filter((c) => c.reading?.light?.length).map((c) => [c.id, c.reading.light]));

export default function TearsPage() {
  return (
    <main className="page">
      <h1>Twoje łzy</h1>
      <div className="divider short" aria-hidden="true" />
      <Tears lights={lights} />
      <p className="lead">
        <Link href="/swiatlo">Mapa Światła</Link> · <Link href="/rozmowa">Wróć do rozmowy</Link>
      </p>
    </main>
  );
}
