import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Nie ma takiej strony" };

export default function NotFound() {
  return (
    <main className="page">
      <h1>Nie ma takiej strony</h1>
      <div className="divider short" aria-hidden="true" />
      <p className="lead">Adres mógł się zmienić.</p>
      <p><Link className="more" href="/">Wróć na początek</Link></p>
    </main>
  );
}
