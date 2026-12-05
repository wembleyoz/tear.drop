// The Witness speaks in short thoughts. In the chat a short answer reads as a psalm: each sentence on
// its own line, one breath under another, with no empty lines between them. The model does not do this
// reliably when asked (it copies the examples instead), so the chat does it here, the same way every time.
// A longer answer (about the deck, say, or the crisis numbers) keeps its paragraphs: lines that long, or
// that many, would run together.

/** The longest thought that still reads as a line. */
const SHORT_LINE = 140;
/** More sentences than this is an explanation, not a breath. */
const MAX_LINES = 4;
/** A message longer than this keeps its paragraphs, whatever its sentences. */
const SHORT_MESSAGE = 240;

const END = ".?!…";
const CAPITAL = /[A-ZĄĆĘŁŃÓŚŹŻ„"]/;
/** A dot after these ends an abbreviation, not a sentence. */
const ABBREVIATION = /(?:^|[\s(])(?:np|tzn|tj|itd|itp|ok|godz|ul|św|dr|prof|ks|wg|por|zob|cdn)\.$/i;
const LIST_LINE = /^\s*(?:[-*•]|\d+[.)])\s/m;

/** Splits one paragraph into sentences, never inside quotes, brackets or *emphasis*. */
function sentences(block: string): string[] {
  const out: string[] = [];
  let start = 0;
  let quote = 0;
  let paren = 0;
  let emphasis = false;
  for (let i = 0; i < block.length; i++) {
    const ch = block[i];
    if (ch === "„") quote++;
    else if (ch === "”" && quote > 0) quote--;
    else if (ch === "(") paren++;
    else if (ch === ")" && paren > 0) paren--;
    else if (ch === "*") {
      while (block[i + 1] === "*") i++;
      emphasis = !emphasis;
      continue;
    }
    if (quote || paren || emphasis) continue;
    // A sentence ends at a run of end marks, or at a closing quote or bracket right after one.
    const closes = (ch === "”" || ch === ")") && END.includes(block[i - 1] ?? "");
    if (!END.includes(ch) && !closes) continue;
    let end = i + 1;
    while (end < block.length && END.includes(block[end])) end++;
    let next = end;
    while (next < block.length && /\s/.test(block[next])) next++;
    if (next > end && next < block.length && CAPITAL.test(block[next]) && !ABBREVIATION.test(block.slice(start, end))) {
      out.push(block.slice(start, end).trim());
      start = next;
    }
    i = end - 1;
  }
  out.push(block.slice(start).trim());
  return out.filter(Boolean);
}

export function asLines(text: string): string {
  const trimmed = text.trim();
  const blocks = trimmed.split(/\n[ \t]*\n+/).map((b) => b.trim());

  if (LIST_LINE.test(trimmed)) return trimmed;
  if (trimmed.length <= SHORT_MESSAGE) {
    const lines = blocks.flatMap((b) => b.split("\n")).flatMap(sentences);
    if (lines.length <= MAX_LINES && lines.every((l) => l.length <= SHORT_LINE)) return lines.join("\n");
  }

  if (blocks.length < 2 || blocks.some((b) => b.length > SHORT_LINE)) return trimmed;
  return blocks.join("\n");
}
