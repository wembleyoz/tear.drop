"use client";

// The person's tears: from the account when signed in, and those that live only in this browser.
// Under each tear, the Light of its card.

import Link from "next/link";
import { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { authClient } from "@/lib/auth/client";
import type { UiTear } from "@/lib/deck";
import type { AccountTear } from "@/lib/records";
import { markDataChanged, parseTears, removeTears, useDataRevision, useKeptTears, type KeptTear } from "../chat-storage";
import { Tear } from "../chat-parts";
import ConfirmDelete from "../confirm-delete";
import { sayDay } from "../dates";
import { moveTearsToAccount } from "../tears-offer";
import { requestDeletion, useAccountRecord } from "../use-account-record";
import { requestConsent } from "../use-consent";

/** The Light of each card, by card id. */
const Lights = createContext<Record<string, string[]>>({});

export default function Tears({ lights }: { lights: Record<string, string[]> }) {
  return (
    <Lights value={lights}>
      <TearsFor />
    </Lights>
  );
}

function TearsFor() {
  const { data: session, isPending, error } = authClient.useSession();
  if (isPending) return <p className="lead">Chwila…</p>;
  if (session) return <SignedIn key={session.user.id} />;
  return (
    <>
      <p className="lead">
        {error
          ? "Nie udało się sprawdzić logowania. Poniżej łzy z tej przeglądarki."
          : "To łzy z tej przeglądarki. Po zalogowaniu można je zachować na koncie i mieć je także na innych urządzeniach."}
      </p>
      <p>
        <Link href="/logowanie">Zaloguj</Link>
      </p>
      <BrowserTears empty="Nie ma tu jeszcze żadnej łzy." />
    </>
  );
}

function SignedIn() {
  return (
    <>
      <AccountTears />
      <BrowserTears title="Tylko w tej przeglądarce" movable />
    </>
  );
}

function AccountTears() {
  // Read again when tears arrive from this browser.
  const { data, problem, change, retry } = useAccountRecord<{ tears: AccountTear[] }>(
    "/api/tears",
    String(useDataRevision()),
  );

  async function remove(id: string) {
    const failed = await requestDeletion(`/api/tears/${id}`);
    if (!failed) {
      change((before) => before && { tears: before.tears.filter((t) => t.id !== id) });
      markDataChanged();
    }
    return failed;
  }

  if (problem) {
    return (
      <div className="form">
        <p className="problem" role="alert">{problem}</p>
        <button type="button" className="quiet" onClick={retry}>Spróbuj jeszcze raz</button>
      </div>
    );
  }
  if (!data) return <p className="lead">Chwila…</p>;
  return (
    <List
      tears={data.tears.map((t) => ({ key: t.id, at: t.at, tear: t.tear, remove: () => remove(t.id) }))}
      empty={
        <p className="lead">
          Na koncie nie ma jeszcze łez. Trafiają tu, gdy <Link href="/ustawienia">zapis jest włączony</Link>.
        </p>
      }
    />
  );
}

/** Tears kept in this browser. Without a title and an empty text it shows nothing when there are none. */
function BrowserTears({ title, empty, movable }: { title?: string; empty?: string; movable?: boolean }) {
  const raw = useKeptTears();
  const tears = useMemo(
    () => (raw === undefined ? null : parseTears(raw).sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""))),
    [raw],
  );
  const [used, setUsed] = useState(false);
  if (!tears || (!tears.length && !used && !empty)) return null;

  async function remove(tear: KeptTear) {
    try {
      removeTears([tear]);
    } catch {
      return "Nie udało się usunąć łzy z tej przeglądarki.";
    }
    setUsed(true);
    markDataChanged();
    return "";
  }

  return (
    <>
      {title && <h3 className="section">{title}</h3>}
      {movable && tears.length > 0 && <MoveToAccount count={tears.length} />}
      <List
        tears={tears.map((t) => ({ key: `${t.at} ${t.sentence}`, at: t.at, tear: t, remove: () => remove(t) }))}
        empty={empty ? <p className="lead">{empty}</p> : null}
      />
    </>
  );
}

/** On this page the way to the account is always there, even after "Zostaw tutaj" in the chat:
 *  the person came here to look after their tears. */
function MoveToAccount({ count }: { count: number }) {
  /** Null until the server has answered. */
  const [consent, setConsent] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    let live = true;
    requestConsent().then(
      (status) => live && setConsent(status.given),
      () => live && setConsent(false),
    );
    return () => {
      live = false;
    };
  }, []);

  async function move() {
    setBusy(true);
    setProblem("");
    try {
      await moveTearsToAccount();
      // The list above reads the account again, and this section goes with the last tear.
      markDataChanged();
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (consent === null) return null;
  if (!consent) {
    return (
      <p className="lead">
        Żeby przenieść je na konto, <Link href="/zgoda">włącz zapis</Link>.
      </p>
    );
  }
  return (
    <div className="form">
      <p className="lead">
        {count === 1 ? "Ta łza jest tylko tutaj." : `Te łzy (${count}) są tylko tutaj.`} Na koncie będą też na innych
        urządzeniach.
      </p>
      <button type="button" className="primary" onClick={move} disabled={busy}>
        {busy ? "Przenoszę…" : "Przenieś na konto"}
      </button>
      {problem && <p className="problem" role="alert">{problem}</p>}
    </div>
  );
}

type Row = { key: string; at: string; tear: UiTear; remove: () => Promise<string> };

function List({ tears, empty }: { tears: Row[]; empty: React.ReactNode }) {
  const [done, setDone] = useState("");
  const [problem, setProblem] = useState("");
  const line = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(
    () => () => {
      setDone("");
      setProblem("");
    },
    [],
  );

  // The deleted tear took its buttons with it, so the focus moves to the line that says so.
  useEffect(() => {
    if (done) line.current?.focus();
  }, [done, tears.length]);

  async function remove(row: Row) {
    setDone("");
    setProblem("");
    const failed = await row.remove();
    if (failed) setProblem(failed);
    else setDone("Łza usunięta.");
    return !failed;
  }

  return (
    <>
      <p ref={line} tabIndex={-1} className="status lead" role="status">{done}</p>
      {problem && <p className="problem" role="alert">{problem}</p>}
      {tears.length === 0 ? empty : (
        <ul className="records">
          {tears.map((row) => (
            <li key={row.key}>
              <Entry row={row} onRemove={() => remove(row)} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Entry({ row, onRemove }: { row: Row; onRemove: () => Promise<boolean> }) {
  const id = useId();
  const light = useContext(Lights)[row.tear.card_id ?? ""];
  return (
    <Tear tear={row.tear}>
      {light && (
        <div className="card-light">
          <div className="card-light-label">Światło tej karty</div>
          <ul>
            {light.map((quality) => (
              <li key={quality}>{quality}</li>
            ))}
          </ul>
        </div>
      )}
      <div id={id} className="meta">
        {[row.tear.card_title && `Karta: ${row.tear.card_title}`, sayDay(row.at)].filter(Boolean).join(" · ")}
      </div>
      <ConfirmDelete
        label="Usuń"
        about={id}
        question="Usunąć tę łzę? Tego nie da się cofnąć."
        keep="Zostaw"
        confirm="Usuń łzę"
        onConfirm={onRemove}
      />
    </Tear>
  );
}
