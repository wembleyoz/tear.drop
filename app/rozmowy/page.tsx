import type { Metadata } from "next";
import Link from "next/link";
import Conversations from "./conversations";

export const metadata: Metadata = { title: "Rozmowy · Teardrop", robots: { index: false } };

export default function ConversationsPage() {
  return (
    <main className="page">
      <h1>Rozmowy</h1>
      <div className="divider short" aria-hidden="true" />
      <Conversations />
      <p className="lead">
        <Link href="/">Wróć do rozmowy</Link>
      </p>
    </main>
  );
}
