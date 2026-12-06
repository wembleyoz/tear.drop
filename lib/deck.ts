// The Teardrop deck: drawing, opening, rendering and searching cards.
//
// The agent never reads the deck itself. Its custom tools are answered from here, so card text
// always comes from the deck and never from the model's memory. renderCard() matches
// skills/swiadek-teardrop/scripts/losuj.py line for line, so the skill, the agent and the
// text pages for other assistants all see the same card.

import { randomInt } from "node:crypto";
import data from "./generated/deck.json";
import texts from "./generated/texts.json";

type Group = {
  id: string;
  name: string;
  name_pl: string;
  order: number;
  kind?: string;
  letter_mark?: string;
};
type Letter = { id: string; name: string; char: string };
type Sefira = { id: string; name: string; meaning_pl: string };
type Gospel = { text: string; ref: string; speaker: string; note: string };
export type Card = {
  id: string;
  group: string;
  order: number;
  title: string;
  letter: string;
  sefira?: string;
  motto?: string;
  symbol: string;
  essence?: string;
  description: string;
  reading: { light: string[]; shadow: string[] };
  affirmation: string;
  gospel?: Gospel;
};

const deck = data.deck as unknown as { groups: Group[]; sefirot: Sefira[] };
const letters = data.letters as Letter[];
export const cards = data.cards as unknown as Card[];
export const manifest: string = texts.manifest;
export const llmsTemplate: string = texts.llms;

const groups = new Map(deck.groups.map((g) => [g.id, g]));
const sefirot = new Map(deck.sefirot.map((s) => [s.id, s]));
const baseLetter = (id: string) => id.replace(/-sofit$/, "");

/** The cards one can draw: every group except the letter key cards, in deck order. */
export const drawableCards = cards.filter((c) => (groups.get(c.group)?.kind ?? "card") === "card");

export const getCard = (id: string) => cards.find((c) => c.id === id);

/** What a person calls each drawable card, by id. Two names belong to two cards each (The Seed and
 *  The Silence), so those carry their group as well: "The Silence (Archetypy)". */
export const cardNames: Record<string, string> = Object.fromEntries(
  drawableCards.map((c) => {
    const shared = drawableCards.some((o) => o.id !== c.id && o.title === c.title);
    return [c.id, shared ? `${c.title} (${groups.get(c.group)!.name_pl})` : c.title];
  }),
);
export const drawCard = () => drawableCards[randomInt(drawableCards.length)];

const letterOf = (id: string) => letters.find((l) => l.id === id)!;
const keyCard = (letterId: string) =>
  cards.find((c) => c.group === "script" && c.letter === baseLetter(letterId));
const siblings = (card: Card) =>
  drawableCards.filter((c) => c.id !== card.id && baseLetter(c.letter) === baseLetter(card.letter));

/** Full card text for the agent: the map (description, light, shadow) plus what may be quoted. */
export function renderCard(card: Card): string {
  const g = groups.get(card.group)!;
  const l = letterOf(card.letter);
  const lines = [
    `KARTA: ${card.title}  (id: ${card.id})`,
    `Grupa: ${g.name} (${g.name_pl})`,
    `Litera: ${l.char}${g.letter_mark ?? ""} ${l.name}`,
  ];
  if (card.sefira) {
    const s = sefirot.get(card.sefira)!;
    lines.push(`Sefira: ${s.name} (${s.meaning_pl})`);
  }
  if (card.motto) lines.push(`Hasło: ${card.motto}`);
  lines.push(`Symbol: ${card.symbol}`);
  if (card.essence) lines.push(`O literze: ${card.essence}`);
  lines.push("", "Opis (mapa dla Świadka, nie do czytania na głos):", card.description, "");
  lines.push("Światło:", ...card.reading.light.map((x) => `- ${x}`));
  lines.push("Cień:", ...card.reading.shadow.map((x) => `- ${x}`));
  lines.push("", "Afirmacja (cytuj dosłownie):", card.affirmation);
  if (card.gospel) {
    const who = card.gospel.speaker === "Jezus" ? "" : `, ${card.gospel.speaker}`;
    lines.push(
      "",
      "Ewangelia (cytuj dosłownie, z sygnaturą):",
      `„${card.gospel.text}” (${card.gospel.ref}${who})`,
      `Dlaczego ten fragment (tylko dla Świadka): ${card.gospel.note}`,
    );
  }
  if (card.group !== "script") {
    const key = keyCard(card.letter);
    if (key) {
      lines.push("", `Karta-klucz litery ${key.title}: ${key.essence}`);
      const sib = siblings(card);
      if (sib.length) {
        lines.push(
          "Ta sama litera prowadzi też do: " +
            sib.map((c) => `${c.title} (${groups.get(c.group)!.name}, id: ${c.id})`).join(", "),
        );
      }
    }
  }
  return lines.join("\n");
}

export type UiCard = {
  id: string;
  title: string;
  group: string;
  group_pl: string;
  letter: string;
  letter_name: string;
  motto?: string;
  symbol: string;
};

/** Only what the person sees on the card itself. Description, light and shadow stay with the agent. */
export function cardForUi(card: Card): UiCard {
  const g = groups.get(card.group)!;
  const l = letterOf(card.letter);
  return {
    id: card.id,
    title: card.title,
    group: g.name,
    group_pl: g.name_pl,
    letter: l.char + (g.letter_mark ?? ""),
    letter_name: l.name,
    motto: card.motto ?? card.essence,
    symbol: card.symbol,
  };
}

export type LightMapData = {
  /** The 22 letters, in the order of the alphabet. */
  letters: { id: string; char: string; name: string }[];
  /** The cards one can draw, each under its letter. */
  cards: { id: string; title: string; motto?: string; group: string; letterId: string }[];
};

/** What the Light map needs: the letters as a wheel and the cards around them. No card texts beyond
 *  what the card itself shows. */
export function lightMapForUi(): LightMapData {
  const ring = cards.filter((c) => c.group === "script").sort((a, b) => a.order - b.order);
  return {
    letters: ring.map((c) => {
      const l = letterOf(c.letter);
      return { id: baseLetter(c.letter), char: l.char, name: l.name };
    }),
    cards: drawableCards.map((c) => ({
      id: c.id,
      title: c.title,
      motto: c.motto ?? c.essence,
      group: c.group,
      letterId: baseLetter(c.letter),
    })),
  };
}

/** The whole deck as the person may see it: groups in deck order, each with its cards. */
export function deckForUi(): { id: string; name: string; name_pl: string; cards: UiCard[] }[] {
  return [...groups.values()]
    .sort((a, b) => a.order - b.order)
    .map((g) => ({
      id: g.id,
      name: g.name,
      name_pl: g.name_pl,
      cards: cards
        .filter((c) => c.group === g.id)
        .sort((a, b) => a.order - b.order)
        .map(cardForUi),
    }))
    .filter((g) => g.cards.length > 0);
}

export type UiTear = {
  sentence: string;
  /** Which card the texts below come from. A saved tear keeps only this and the sentence. */
  card_id?: string;
  card_title?: string;
  gospel_text?: string;
  gospel_ref?: string;
  gospel_speaker?: string;
  affirmation?: string;
};

/** Gospel passage and affirmation, shown after the person names their recognition. */
export function tearForUi(sentence: string, card?: Card): UiTear {
  if (!card) return { sentence };
  return {
    sentence,
    card_id: card.id,
    card_title: card.title,
    gospel_text: card.gospel?.text,
    gospel_ref: card.gospel?.ref,
    gospel_speaker: card.gospel?.speaker,
    affirmation: card.affirmation,
  };
}

/** One line per card: id, title, group and motto (or the letter's essence). */
export function cardIndex(): string {
  return cards
    .map((c) => `- ${c.id}: ${c.title} (${groups.get(c.group)!.name}) - ${c.motto ?? c.essence}`)
    .join("\n");
}

// Search -------------------------------------------------------------------------------------
//
// 74 cards and one manifest fit in memory, so retrieval is BM25 over short documents. Polish
// inflects heavily (Marta, Marto; przebaczenie, przebaczyć), so words are compared by a short
// prefix with diacritics removed. Crude, but it needs no stemmer and no extra service.
// Same algorithm as app/deck.py.

const STOP = new Set(
  "i w z na do nie to sie jest o a ze co jak ale czy ktora ktory ktore karta karty mowi gdzie jaka jaki".split(" "),
);

const fold = (text: string) =>
  text
    .replace(/ł/g, "l")
    .replace(/Ł/g, "L")
    .normalize("NFKD")
    .replace(/[^\x00-\x7F]/g, "")
    .toLowerCase();

const stem = (w: string) => (w.length > 6 ? w.slice(0, 5) : w.slice(0, Math.max(3, w.length - 1)));

const terms = (text: string) =>
  (fold(text).match(/\w+/g) ?? []).filter((w) => !STOP.has(w) && w.length > 1).map(stem);

type Doc = {
  kind: "card" | "manifest";
  id?: string;
  title: string;
  snippet: string;
  gospelRef?: string;
  terms: string[];
};

const documents: Doc[] = [
  ...cards.map((c): Doc => {
    const parts = [
      c.title,
      groups.get(c.group)!.name_pl,
      c.motto ?? "",
      c.essence ?? "",
      c.symbol ?? "",
      c.description ?? "",
      ...(c.reading?.light ?? []),
      ...(c.reading?.shadow ?? []),
      c.affirmation ?? "",
      c.gospel?.text ?? "",
      c.gospel?.ref ?? "",
      c.gospel?.speaker ?? "",
      c.gospel?.note ?? "",
    ];
    // The title and motto say what the card is about, so they count twice.
    const head = [c.title, c.motto ?? ""];
    return {
      kind: "card",
      id: c.id,
      title: c.title,
      snippet: c.motto ?? c.essence ?? "",
      gospelRef: c.gospel?.ref,
      terms: terms([...head, ...head, ...parts].join(" ")),
    };
  }),
  ...manifest.split(/\n(?=#{2,3} )/).map((section): Doc => {
    const [first, ...rest] = section.split("\n");
    return {
      kind: "manifest",
      title: first.replace(/^#+\s*/, "").trim(),
      snippet: rest.join(" ").trim().slice(0, 400),
      terms: terms(section),
    };
  }),
];

const avgLength = documents.reduce((n, d) => n + d.terms.length, 0) / documents.length;
const docFreq = new Map<string, number>();
for (const d of documents) for (const t of new Set(d.terms)) docFreq.set(t, (docFreq.get(t) ?? 0) + 1);

export function searchDeck(query: string, limit = 5): Doc[] {
  const q = new Set(terms(query));
  if (!q.size) return [];
  const n = documents.length;
  const scored: [number, Doc][] = [];
  for (const d of documents) {
    const tf = new Map<string, number>();
    for (const t of d.terms) tf.set(t, (tf.get(t) ?? 0) + 1);
    let score = 0;
    for (const t of q) {
      const f = tf.get(t);
      if (!f) continue;
      const df = docFreq.get(t)!;
      const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
      score += (idf * f * 2.2) / (f + 1.2 * (0.25 + (0.75 * d.terms.length) / avgLength));
    }
    if (score > 0) scored.push([score, d]);
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map(([, d]) => d);
}

/** Search results as text. `openHint` says how to open a card (a tool for the agent, a URL for others). */
export function renderSearch(query: string, results: Doc[], openHint: string): string {
  if (!results.length) return `Nic w talii nie pasuje do: '${query}'. Nie dopowiadaj treści z pamięci.`;
  const lines = [`Wyniki dla '${query}' (najlepsze najpierw). Pełną treść karty da ${openHint}:`];
  for (const d of results) {
    if (d.kind === "card") {
      const ref = d.gospelRef ? `, Ewangelia: ${d.gospelRef}` : "";
      lines.push(`- karta ${d.id}: ${d.title} - ${d.snippet}${ref}`);
    } else {
      lines.push(`- manifest, część „${d.title}”: ${d.snippet}`);
    }
  }
  return lines.join("\n");
}
