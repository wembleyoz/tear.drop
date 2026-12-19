"use client";

// A saved conversation, to read, with its name to change, the way back into it, a file to take it
// away and the way to delete it.

import { useRouter } from "next/navigation";
import { useState } from "react";
import { conversationExport, exportFileName } from "@/lib/conversation-export";
import type { ConversationDetail } from "@/lib/records";
import { markDataChanged } from "../../chat-storage";
import { Item } from "../../chat-parts";
import ConfirmDelete from "../../confirm-delete";
import { sayDayAndTime } from "../../dates";
import { requestDeletion, useAccountRecord } from "../../use-account-record";
import { useTabTitle } from "../../use-tab-title";
import SignedIn from "../signed-in";
import Continue from "./continue";
import Title from "./title";

export default function Preview({ id }: { id: string }) {
  return (
    <SignedIn>
      <Transcript key={id} id={id} />
    </SignedIn>
  );
}

function Transcript({ id }: { id: string }) {
  const { data, missing, problem, retry, change } = useAccountRecord<ConversationDetail>(
    `/api/conversations/${encodeURIComponent(id)}`,
  );
  const router = useRouter();
  const [failed, setFailed] = useState("");
  useTabTitle(data?.title);

  async function remove() {
    setFailed("");
    const error = await requestDeletion(`/api/conversations/${encodeURIComponent(id)}`);
    if (error) {
      setFailed(error);
      return false;
    }
    // The menu and a chat that holds this conversation read again.
    markDataChanged();
    router.push("/rozmowy");
    return true;
  }

  // The file is made here from what is already on screen; nothing is sent anywhere.
  function download() {
    if (!data) return;
    const blob = new Blob([JSON.stringify(conversationExport(data), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = exportFileName(data);
    link.click();
    // Some browsers read the address only after the click returns.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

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
      <Title id={id} title={data.title} onRenamed={(title) => change({ ...data, title })} />
      <p className="lead">{sayDayAndTime(data.at)}</p>
      <div className="transcript">
        {data.items.map((item, i) => (
          <Item key={i} item={item} />
        ))}
      </div>
      {data.ended ? <p className="lead">Ta rozmowa doszła do swojego końca. Można ją tylko czytać.</p> : <Continue id={id} />}
      <div className="form">
        <button type="button" className="quiet small" onClick={download}>
          Pobierz rozmowę (JSON)
        </button>
        {failed && <p className="problem" role="alert">{failed}</p>}
        <ConfirmDelete
          label="Usuń rozmowę"
          question={`Usunąć tę rozmowę razem z jej zapisem po stronie Anthropic?${
            data.items.some((item) => item.kind === "tear") ? " Łzy z niej zostaną na stronie „Twoje łzy”." : ""
          } Tego nie da się cofnąć.`}
          keep="Zostaw"
          confirm="Usuń rozmowę"
          onConfirm={remove}
        />
      </div>
    </>
  );
}
