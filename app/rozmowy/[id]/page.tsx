import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Preview from "./preview";

export const metadata: Metadata = { title: "Rozmowa · Teardrop", robots: { index: false } };

export default function ConversationPage({ params }: PageProps<"/rozmowy/[id]">) {
  return (
    <main className="page">
      <h1>Rozmowa</h1>
      <div className="divider short" aria-hidden="true" />
      <Suspense fallback={<p className="lead">Chwila…</p>}>
        {params.then(({ id }) => (
          <Preview id={id} />
        ))}
      </Suspense>
      <p className="lead">
        <Link href="/rozmowy">Wszystkie rozmowy</Link>
      </p>
    </main>
  );
}
