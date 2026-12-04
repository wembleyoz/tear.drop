"use client";

// A saved conversation, to read, with the way back into it.

import type { ConversationDetail } from "@/lib/records";
import { Item } from "../../chat-parts";
import { sayDayAndTime } from "../../dates";
import { useAccountRecord } from "../../use-account-record";
import SignedIn from "../signed-in";
import Continue from "./continue";

export default function Preview({ id }: { id: string }) {
  return (
    <SignedIn>
      <Transcript key={id} id={id} />
    </SignedIn>
  );
}

function Transcript({ id }: { id: string }) {
  const { data, missing, problem, retry } = useAccountRecord<ConversationDetail>(
    `/api/conversations/${encodeURIComponent(id)}`,
  );
  if (missing) return <p className="lead" role="status">Nie ma takiej rozmowy.</p>;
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
      <p className="lead">{sayDayAndTime(data.at)}</p>
      <div className="transcript">
        {data.items.map((item, i) => (
          <Item key={i} item={item} />
        ))}
      </div>
      {data.ended ? <p className="lead">Ta rozmowa doszła do swojego końca. Można ją tylko czytać.</p> : <Continue id={id} />}
    </>
  );
}
