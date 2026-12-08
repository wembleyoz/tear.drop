// A conversation's name as the person may set it, read the same way in the browser and on the server.

export const MAX_TITLE_CHARS = 60;

/** The name as it is kept: one line, spaces collapsed, at most MAX_TITLE_CHARS characters. Empty
 *  when nothing is left, which is not a name. */
export function cleanTitle(raw: string): string {
  return Array.from(raw.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim())
    .slice(0, MAX_TITLE_CHARS)
    .join("")
    .trim();
}
