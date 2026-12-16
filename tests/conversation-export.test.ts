// A saved conversation as a file to take away: words, cards and tears, without lines about failed turns.

import assert from "node:assert/strict";
import { test } from "node:test";
import { conversationExport, exportFileName } from "../lib/conversation-export";
import type { ConversationDetail } from "../lib/records";

const detail: ConversationDetail = {
  id: "x",
  at: new Date(2026, 11, 16, 16, 28).toISOString(),
  title: "Cisza po pracy",
  ended: false,
  items: [
    { kind: "person", text: "Coś mnie dziś cieszy." },
    { kind: "witness", id: "a", text: "Co to jest?", final: true },
    { kind: "witness", id: "b", text: " ", final: true },
    {
      kind: "card",
      card: { id: "c", title: "Karta", group: "light", group_pl: "Światło", letter: "a", letter_name: "Alef", symbol: "" },
    },
    { kind: "error", text: "Świadek nie może teraz odpowiedzieć." },
    { kind: "tear", tear: { sentence: "Widzę to.", card_id: "c", card_title: "Karta", affirmation: "…" } },
  ],
};

test("words, cards and tears in order, without failed turns or empty replies", () => {
  const out = conversationExport(detail);
  assert.equal(out.title, "Cisza po pracy");
  assert.equal(out.ended, false);
  assert.deepEqual(out.entries, [
    { type: "person", text: "Coś mnie dziś cieszy." },
    { type: "witness", text: "Co to jest?" },
    { type: "card", title: "Karta", group: "Światło", letter: "Alef" },
    { type: "tear", sentence: "Widzę to.", card: "Karta" },
  ]);
});

test("the file is named by the day the conversation began", () => {
  assert.equal(exportFileName(detail), "teardrop-rozmowa-2026-12-16.json");
  assert.equal(exportFileName({ ...detail, at: "nonsense" }), "teardrop-rozmowa-bez-daty.json");
});
