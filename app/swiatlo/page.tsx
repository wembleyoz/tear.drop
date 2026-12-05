import type { Metadata } from "next";
import Link from "next/link";
import { lightMapForUi } from "@/lib/deck";
import LightMap from "./light-map";

export const metadata: Metadata = { title: "Mapa Światła", robots: { index: false } };

// The Light map: the 22 letters as a wheel, each card of the deck beside its letter. A card lights up
// when a tear was wept at it, and with it the thread to its letter. The wheel is built here; the
// person's tears are laid on it in the browser.

export default function LightMapPage() {
  return (
    <main className="page light-page">
      <h1>Mapa Światła</h1>
      <div className="divider short" aria-hidden="true" />
      <LightMap data={lightMapForUi()} />
      <p className="lead">
        <Link href="/lzy">Twoje łzy</Link> · <Link href="/rozmowa">Wróć do rozmowy</Link>
      </p>
    </main>
  );
}
