"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { ConversationSummary } from "@/lib/records";
import { markDataChanged } from "../chat-storage";
import ConfirmDelete from "../confirm-delete";
import { sayDayAndTime } from "../dates";
import { requestDeletion, useAccountRecord } from "../use-account-record";
import SignedIn from "./signed-in";

export default function Conversations() {
  return (
    <SignedIn>
      <List />
    </SignedIn>
  );
}

function List() {
  const { data, problem, change, retry } = useAccountRecord<{ conversations: ConversationSummary[] }>(
    "/api/conversations",
  );
  const [done, setDone] = useState("");
  const [failed, setFailed] = useState("");
  const line = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(
    () => () => {
      setDone("");
      setFailed("");
    },
    [],
  );

  // The deleted conversation took its buttons with it, so the focus moves to the line that says so.
  const count = data?.conversations.length;
  useEffect(() => {
    if (done) line.current?.focus();
  }, [done, count]);

  async function remove(id: string) {
    setDone("");
    setFailed("");
    const error = await requestDeletion(`/api/conversations/${id}`);
    if (error) {
      setFailed(error);
      return false;
    }
    change((before) => before && { conversations: before.conversations.filter((c) => c.id !== id) });
    markDataChanged();
    setDone("Rozmowa usunięta.");
    return true;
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
    <>
      <p ref={line} tabIndex={-1} className="status lead" role="status">{done}</p>
      {failed && <p className="problem" role="alert">{failed}</p>}
      {data.conversations.length === 0 ? (
        <p className="lead">
          Nie ma jeszcze zapisanych rozmów. Trafiają tu, gdy <Link href="/ustawienia">zapis jest włączony</Link>.
        </p>
      ) : (
        <ul className="records">
          {data.conversations.map((c) => (
            <li key={c.id}>
              <Row conversation={c} onRemove={() => remove(c.id)} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Row({ conversation, onRemove }: { conversation: ConversationSummary; onRemove: () => Promise<boolean> }) {
  const id = useId();
  const kept = conversation.hasTear ? " Łzy z niej zostaną na stronie „Twoje łzy”." : "";
  return (
    <article className="record">
      <Link id={id} href={`/rozmowy/${conversation.id}`}>{conversation.title ?? sayDayAndTime(conversation.at)}</Link>
      <div className="meta">
        {conversation.title && `${sayDayAndTime(conversation.at)} · `}
        {conversation.cardTitle ? `Karta: ${conversation.cardTitle}` : "Bez karty"}
        {" · "}
        {conversation.hasTear ? "ze łzą" : "bez łzy"}
      </div>
      <ConfirmDelete
        label="Usuń"
        about={id}
        question={`Usunąć tę rozmowę razem z jej zapisem po stronie Anthropic?${kept} Tego nie da się cofnąć.`}
        keep="Zostaw"
        confirm="Usuń rozmowę"
        onConfirm={onRemove}
      />
    </article>
  );
}
