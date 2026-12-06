"use client";

// Sharing the card of the day: its picture, its name and motto, and a link to the calendar. Only
// the card, never a tear: tears stay with the person. On a phone the system's share sheet opens;
// where a browser cannot share, the words and the link are copied instead.

import { useEffect, useState } from "react";
import type { UiCard } from "@/lib/deck";
import { SITE_URL } from "@/lib/site";

export default function ShareToday({ card }: { card: UiCard }) {
  const [picture, setPicture] = useState<File>();
  const [said, setSaid] = useState("");
  const url = `${SITE_URL}/dni`;
  const text = `Karta dnia w Teardrop: ${card.title}` + (card.motto ? `\n„${card.motto}”` : "");

  // Fetched ahead, so that the share sheet opens straight from the click: some browsers refuse
  // to share once the click has waited on the network.
  useEffect(() => {
    let live = true;
    fetch(`/card/${card.id}/image`)
      .then((res) => (res.ok ? res.blob() : undefined))
      .then((blob) => {
        if (live && blob) setPicture(new File([blob], `teardrop-${card.id}.png`, { type: "image/png" }));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [card.id]);

  async function share() {
    setSaid("");
    try {
      if (navigator.share) {
        const data: ShareData = { title: `Karta dnia: ${card.title}`, text, url };
        if (picture && navigator.canShare?.({ files: [picture] })) data.files = [picture];
        await navigator.share(data);
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setSaid("Skopiowane. Możesz to wkleić, gdzie chcesz.");
    } catch (e) {
      // Closing the share sheet is not a failure.
      if ((e as Error).name !== "AbortError") setSaid("Nie udało się udostępnić.");
    }
  }

  return (
    <div className="day-share">
      <button type="button" className="quiet small" onClick={share}>
        Udostępnij kartę dnia
      </button>
      <p className="day-share-said" role="status">{said}</p>
    </div>
  );
}
