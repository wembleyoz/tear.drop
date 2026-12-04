import type { Metadata } from "next";
import LoginForm from "./login-form";

export const metadata: Metadata = { title: "Logowanie", robots: { index: false } };

export default function LoginPage() {
  return (
    <main className="page">
      <h1>Logowanie</h1>
      <div className="divider short" aria-hidden="true" />
      <LoginForm />
    </main>
  );
}
