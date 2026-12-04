"use client";

// Sign-in with a one-time code sent by e-mail. The first sign-in creates the account, so there is
// no separate registration and no password.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { CHAT_PATH } from "../card-links";
import { requestConsent } from "../use-consent";

function messageFor(error: unknown): string {
  const { error: raw, status } = (error ?? {}) as { error?: { code?: string }; status?: number };
  if (status === 429) return "Za dużo prób w krótkim czasie. Poczekaj chwilę i spróbuj ponownie.";
  switch (raw?.code) {
    case "INVALID_OTP":
      return "Ten kod się nie zgadza. Sprawdź go i wpisz jeszcze raz.";
    case "OTP_EXPIRED":
      return "Ten kod już wygasł. Poproś o nowy.";
    case "TOO_MANY_ATTEMPTS":
      return "Za dużo prób z tym kodem. Poproś o nowy.";
    case "INVALID_EMAIL":
      return "Sprawdź, czy adres e-mail jest pełny.";
    default:
      return "Coś poszło nie tak. Spróbuj jeszcze raz za chwilę.";
  }
}

export default function LoginForm() {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState("");

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setProblem("");
    setNotice("");
    try {
      await action();
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  const sendCode = () =>
    run(async () => {
      const { error } = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: "sign-in" });
      if (error) throw error;
      setStep("code");
      setCode("");
      setNotice(`Kod jest w drodze na adres ${email.trim()}. Zajrzyj też do spamu.`);
    });

  const signIn = () =>
    run(async () => {
      const { error } = await authClient.signIn.emailOtp({ email: email.trim(), otp: code.trim() });
      if (error) throw error;
      setStep("email");
      setCode("");
      // Without consent to saving, the consent screen comes next. If it cannot be checked now,
      // nothing is saved anyway, so the way back to the conversation stays open.
      const consent = await requestConsent().catch(() => null);
      router.push(consent && !consent.given ? "/zgoda" : CHAT_PATH);
    });

  const submit = (action: () => void) => (e: FormEvent) => {
    e.preventDefault();
    if (!busy) action();
  };

  function changeAddress() {
    setStep("email");
    setNotice("");
    setProblem("");
  }

  async function signOut() {
    await run(async () => {
      const { error } = await authClient.signOut();
      if (error) throw error;
    });
  }

  if (isPending) return <p className="lead">Chwila…</p>;

  if (session) {
    return (
      <div className="form">
        <p className="lead">Zalogowane konto: {session.user.email}</p>
        <Link href="/rozmowa">Wróć do rozmowy</Link>
        <Link href="/ustawienia">Ustawienia</Link>
        <button type="button" className="quiet" onClick={signOut} disabled={busy}>Wyloguj</button>
        {problem && <p className="problem" role="alert">{problem}</p>}
      </div>
    );
  }

  return (
    <>
      <p className="lead">
        {step === "email"
          ? "Podaj adres e-mail, a przyjdzie na niego kod. Hasło nie jest potrzebne, a przy pierwszym logowaniu konto powstaje samo."
          : "Wpisz kod z wiadomości."}
      </p>

      {step === "email" ? (
        <form key="email" className="form" onSubmit={submit(sendCode)}>
          <label htmlFor="email">Adres e-mail</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit" className="primary" disabled={busy || !email.trim()}>Wyślij kod</button>
        </form>
      ) : (
        <form key="code" className="form" onSubmit={submit(signIn)}>
          <label htmlFor="code">Kod z e-maila</label>
          <input
            id="code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={10}
            required
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button type="submit" className="primary" disabled={busy || !code.trim()}>Zaloguj</button>
          <button type="button" className="quiet" onClick={sendCode} disabled={busy}>Wyślij nowy kod</button>
          <button type="button" className="quiet" onClick={changeAddress} disabled={busy}>Zmień adres</button>
        </form>
      )}

      <p className="status" role="status">{notice}</p>
      {problem && <p className="problem" role="alert">{problem}</p>}
      <p className="lead">
        <Link href="/rozmowa">Rozmowa działa także bez logowania.</Link>
      </p>
      <p className="lead">
        <Link href="/prywatnosc">Polityka prywatności (szkic)</Link>
      </p>
    </>
  );
}
