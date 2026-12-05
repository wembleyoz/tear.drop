// The Witness often answers in a few short thoughts, each in its own paragraph. In the chat they read
// better as lines of one breath, one under another, so the empty lines between them go. A longer
// answer (about the deck, say) keeps its paragraphs: lines that long would run together.

/** The longest thought that still reads as a line. */
const SHORT_LINE = 140;

export function asLines(text: string): string {
  const blocks = text.trim().split(/\n[ \t]*\n+/);
  if (blocks.length < 2 || blocks.some((b) => b.length > SHORT_LINE)) return text.trim();
  return blocks.map((b) => b.trim()).join("\n");
}
