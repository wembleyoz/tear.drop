import type { Metadata } from "next";
import Link from "next/link";
import Tears from "./tears";

export const metadata: Metadata = { title: "Twoje łzy · Teardrop", robots: { index: false } };

export default function TearsPage() {
  return (
    <main className="page">
      <h1>Twoje łzy</h1>
      <div className="divider short" aria-hidden="true" />
      <Tears />
      <p className="lead">
        <Link href="/">Wróć do rozmowy</Link>
      </p>
    </main>
  );
}
