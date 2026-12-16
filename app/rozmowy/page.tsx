import type { Metadata } from "next";
import Link from "next/link";
import Conversations from "./conversations";

export const metadata: Metadata = { title: "Pamiętnik", robots: { index: false } };

export default function ConversationsPage() {
  return (
    <main className="page">
      <h1>Pamiętnik</h1>
      <div className="divider short" aria-hidden="true" />
      <p className="lead">Twoje zapisane rozmowy, dzień po dniu.</p>
      <Conversations />
      <p className="lead">
        <Link href="/rozmowa">Wróć do rozmowy</Link>
      </p>
    </main>
  );
}
