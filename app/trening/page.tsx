import type { Metadata } from "next";
import Link from "next/link";
import Exercises from "./exercises";

export const metadata: Metadata = {
  title: "Trening",
  description: "Trening mistyczny w dwunastu prowadzonych ćwiczeniach. Każde trwa 3, 7 albo 12 minut.",
  alternates: { canonical: "/trening" },
};

export default function ExercisesPage() {
  return (
    <main className="ex-page">
      <h1 className="sr-only">Trening</h1>
      <Exercises />
      <p className="ex-band ex-foot">
        <Link href="/rozmowa">Wróć do rozmowy</Link>
      </p>
    </main>
  );
}
