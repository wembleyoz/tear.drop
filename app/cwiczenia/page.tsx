import type { Metadata } from "next";
import Link from "next/link";
import Exercises from "./exercises";

export const metadata: Metadata = {
  title: "Trening",
  description: "Trening mistyczny w dwunastu prowadzonych ćwiczeniach. Każde trwa 3, 7 albo 12 minut.",
  alternates: { canonical: "/cwiczenia" },
};

export default function ExercisesPage() {
  return (
    <main className="ex-page">
      <header className="ex-band ex-head">
        <h1>Trening</h1>
        <p>Ćwiczenia mistyczne</p>
      </header>
      <Exercises />
      <p className="ex-band ex-foot">
        <Link href="/rozmowa">Wróć do rozmowy</Link>
      </p>
    </main>
  );
}
