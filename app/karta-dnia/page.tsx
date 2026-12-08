import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { daysSoFar } from "@/lib/daily";
import { cardNames } from "@/lib/deck";
import Days from "./days";

export const metadata: Metadata = {
  title: "Karta dnia",
  description:
    "Karta dnia Teardrop: jedna karta dla wszystkich, od północy do północy czasu polskiego, i karty minionych dni.",
  alternates: { canonical: "/karta-dnia" },
};

export default function DaysPage() {
  return (
    <main className="page">
      <h1>Karta dnia</h1>
      <div className="divider short" aria-hidden="true" />
      <p className="lead">
        Każdego dnia na stole leży jedna karta, ta sama dla wszystkich do północy.
      </p>
      <Suspense fallback={<p className="lead">Chwila…</p>}>
        <DaysSoFar />
      </Suspense>
      <p className="lead">
        <Link href="/rozmowa">Wróć do rozmowy</Link>
      </p>
    </main>
  );
}

async function DaysSoFar() {
  await connection(); // today is read at request time, never at build time
  return <Days days={daysSoFar().reverse()} names={cardNames} />;
}
