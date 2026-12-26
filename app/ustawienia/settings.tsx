"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { authClient } from "@/lib/auth/client";
import { forgetConversation, markDataChanged } from "../chat-storage";
import ConfirmDelete from "../confirm-delete";
import { sayDay } from "../dates";
import { useConsent } from "../use-consent";
import { requestDeletion } from "../use-account-record";
import PracticeSaving from "./practice-saving";

/** Marks the address of the page loaded right after an account was deleted. */
const GONE = "#konto-usuniete";
const never = () => () => {};
const useJustDeleted = () => useSyncExternalStore(never, () => window.location.hash === GONE, () => false);

export default function Settings() {
  const { data: session, isPending } = authClient.useSession();
  const deleted = useJustDeleted();
  if (isPending) return <p className="lead">Chwila…</p>;
  return (
    <>
      {session ? (
        <>
          <p className="lead">Konto: {session.user.email}</p>
          <Saving key={`saving ${session.user.id}`} />
          <PracticeSaving key={`practice ${session.user.id}`} />
          <YourData key={`data ${session.user.id}`} />
          <Account key={`account ${session.user.id}`} />
        </>
      ) : (
        <div className="form">
          {deleted && (
            <p className="lead" role="status">
              Konto i zapisane na nim dane zostały usunięte z bazy. Zapis rozmów po stronie Anthropic jest usuwany.
            </p>
          )}
          <p className="lead">Ustawienia dotyczą zalogowanego konta.</p>
          <Link href="/logowanie">Zaloguj</Link>
          <Link href="/rozmowa">Wróć do rozmowy</Link>
        </div>
      )}
      <p className="lead">
        <Link href="/prywatnosc">Polityka prywatności (szkic)</Link>
      </p>
    </>
  );
}

/** Consent to saving: its state, and the way to withdraw it. */
function Saving() {
  const { status, problem, busy, change, retry } = useConsent();
  const [asking, setAsking] = useState(false);
  const [withdrawn, setWithdrawn] = useState(false);
  const withdrawButton = useRef<HTMLButtonElement>(null);
  const keepButton = useRef<HTMLButtonElement>(null);
  const state = useRef<HTMLParagraphElement>(null);
  const returnFocus = useRef(false);

  // A question left open, or an old note, should not be waiting on return.
  useLayoutEffect(
    () => () => {
      setAsking(false);
      setWithdrawn(false);
    },
    [],
  );

  // The safe answer gets the focus when the question opens, and the first button when it closes.
  useEffect(() => {
    if (asking) keepButton.current?.focus();
    else if (returnFocus.current) withdrawButton.current?.focus();
    returnFocus.current = false;
  }, [asking]);

  function keep() {
    returnFocus.current = true;
    setAsking(false);
  }

  async function withdraw() {
    if (await change("DELETE")) {
      markDataChanged();
      setAsking(false);
      setWithdrawn(true);
      // The buttons are gone now, so the focus moves to the line that says what happened.
      state.current?.focus();
    }
  }

  return (
    <section className="form" aria-labelledby="saving-title">
      <h3 id="saving-title">Zapis rozmów i łez</h3>

      <p ref={state} tabIndex={-1} className="lead" role="status">
        {!status
          ? problem ? "" : "Chwila…"
          : status.given
            ? `Włączony od ${sayDay(status.givenAt!)}.`
            : withdrawn
              ? "Wyłączony. Zapisane rozmowy i łzy zostały usunięte z bazy. Ich zapis po stronie Anthropic jest usuwany."
              : "Wyłączony. Rozmowy i łzy nie są zapisywane."}
      </p>

      {status && !status.given && <Link href="/zgoda">Włącz zapis</Link>}

      {status?.given && !asking && (
        <button ref={withdrawButton} type="button" className="quiet" onClick={() => setAsking(true)}>
          Wycofaj zgodę
        </button>
      )}

      {status?.given && asking && (
        <div className="confirm" role="group" aria-labelledby="withdraw-question">
          <p id="withdraw-question">
            Wycofanie zgody usunie z bazy wszystkie rozmowy i łzy zapisane na tym koncie, a także zapis tych rozmów po
            stronie Anthropic. Tego nie da się cofnąć.
          </p>
          <button ref={keepButton} type="button" className="primary" onClick={keep} disabled={busy}>
            Zostaw jak jest
          </button>
          <button type="button" className="quiet" onClick={withdraw} disabled={busy}>Wycofaj i usuń</button>
        </div>
      )}

      {problem && <p className="problem" role="alert">{problem}</p>}
      {problem && !status && (
        <button type="button" className="quiet" onClick={retry}>Spróbuj jeszcze raz</button>
      )}
    </section>
  );
}

const NOT_READY = "Nie udało się teraz przygotować pliku. Spróbuj za chwilę.";

/** The person's records, and a copy of all of them as a file. */
function YourData() {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [problem, setProblem] = useState("");

  useLayoutEffect(
    () => () => {
      setNote("");
      setProblem("");
    },
    [],
  );

  async function download() {
    setBusy(true);
    setNote("");
    setProblem("");
    // Fetched first, so that a failure is said here instead of being saved as the file.
    const response = await fetch("/api/account/export", { cache: "no-store" }).catch(() => null);
    const file = response?.ok ? await response.blob().catch(() => null) : null;
    if (file) {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = response!.headers.get("Content-Disposition")?.match(/filename="(.+)"/)?.[1] ?? "teardrop-dane.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
      setNote("Pobieranie pliku rozpoczęte.");
    } else {
      setProblem((await response?.json().catch(() => null))?.error ?? NOT_READY);
    }
    setBusy(false);
  }

  return (
    <section className="form" aria-labelledby="data-title">
      <h3 id="data-title">Twoje dane</h3>
      <Link href="/lzy">Twoje łzy</Link>
      <Link href="/rozmowy">Pamiętnik</Link>
      <Link href="/cwiczenia">Trening</Link>
      <p id="download-about" className="lead">
        Wszystko, co jest zapisane na koncie, w jednym pliku JSON. Treść jest w nim jawna.
      </p>
      <button type="button" className="quiet" onClick={download} disabled={busy} aria-describedby="download-about">
        Pobierz moje dane
      </button>
      <p className="status lead" role="status">{note}</p>
      {problem && <p className="problem" role="alert">{problem}</p>}
    </section>
  );
}

/** The end of the account, and of everything kept for it. */
function Account() {
  const [problem, setProblem] = useState("");
  useLayoutEffect(() => () => setProblem(""), []);

  async function remove() {
    setProblem("");
    const failed = await requestDeletion("/api/account");
    if (failed) {
      setProblem(failed);
      return false;
    }
    forgetConversation();
    // A full load, so that nothing of the account stays in this tab.
    window.history.replaceState(null, "", `/ustawienia${GONE}`);
    window.location.reload();
    return true;
  }

  return (
    <section className="form" aria-labelledby="account-title">
      <h3 id="account-title">Usunięcie konta</h3>
      <p id="account-about" className="lead">
        Usuwa konto, zapisane na nim rozmowy, łzy i ślady treningu, ślad zgód oraz zapis tych rozmów po stronie
        Anthropic. Łzy i ślady treningu zapisane tylko w tej przeglądarce zostają. Rozmów, które nie były zapisywane na koncie, nie da się z nim powiązać, więc ich to
        nie obejmuje.
      </p>
      <ConfirmDelete
        label="Usuń wszystko i konto"
        about="account-about"
        question="Usunąć konto i wszystko, co jest na nim zapisane? Tego nie da się cofnąć."
        keep="Zostaw konto"
        confirm="Usuń na zawsze"
        onConfirm={remove}
      />
      {problem && <p className="problem" role="alert">{problem}</p>}
    </section>
  );
}
