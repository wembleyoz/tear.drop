import type { Metadata } from "next";
import Settings from "./settings";

export const metadata: Metadata = { title: "Ustawienia", robots: { index: false } };

export default function SettingsPage() {
  return (
    <main className="page">
      <h1>Ustawienia</h1>
      <div className="divider short" aria-hidden="true" />
      <Settings />
    </main>
  );
}
