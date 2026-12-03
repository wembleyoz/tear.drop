// Copy the deck from the repository into web/lib/generated/, so the app can be deployed on its own
// (Vercel uploads only this folder). Runs before `next dev` and `next build` when ../data exists;
// without it (e.g. on Vercel) the committed copy is used as is.
//
//   node scripts/sync-deck.mjs

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const web = join(dirname(fileURLToPath(import.meta.url)), "..");
const root = join(web, "..");
const data = join(root, "data");
const out = join(web, "lib", "generated");

if (!existsSync(data)) {
  console.log("sync-deck: ../data not found, keeping lib/generated as it is");
  process.exit(0);
}

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const deck = readJson(join(data, "deck.json"));
const letters = readJson(join(data, "letters.json"));
const order = Object.fromEntries(deck.groups.map((g) => [g.id, g.order]));

const cards = readdirSync(join(data, "cards"))
  .flatMap((group) =>
    readdirSync(join(data, "cards", group))
      .filter((f) => f.endsWith(".json"))
      .map((f) => readJson(join(data, "cards", group, f))),
  )
  .sort((a, b) => order[a.group] - order[b.group] || a.order - b.order)
  .map((card) => {
    delete card.source; // where the text came from in the original files; not needed by the app
    return card;
  });

mkdirSync(out, { recursive: true });
writeFileSync(join(out, "deck.json"), JSON.stringify({ deck, letters, cards }, null, 1) + "\n");
writeFileSync(
  join(out, "texts.json"),
  JSON.stringify(
    {
      manifest: readFileSync(join(root, "MANIFEST.md"), "utf8"),
      llms: readFileSync(join(root, "app", "prompts", "llms.txt"), "utf8"),
    },
    null,
    1,
  ) + "\n",
);
console.log(`sync-deck: ${cards.length} cards -> lib/generated`);
