// Plain-text responses for AI assistants (Grok and others) that read the site by URL.
// They lead the conversation themselves with these pages, so nothing here calls the agent or the API.

export function text(body: string, status = 200): Response {
  return new Response(body.endsWith("\n") ? body : body + "\n", {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
      "X-Robots-Tag": "noindex",
    },
  });
}

/** The public address of this site, as the visitor sees it (works behind Vercel's proxy). */
export function baseUrl(request: Request): string {
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? url.host;
  const proto = request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  return `${proto}://${host}`;
}
