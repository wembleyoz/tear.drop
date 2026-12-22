"use client";

// Shown in place of everything when the page itself breaks. It replaces the root layout, so it brings
// its own html and body.

import "./globals.css";

export default function GlobalError() {
  return (
    <html lang="pl">
      <body>
        <title>Coś poszło nie tak · Teardrop</title>
        <main className="page">
          <h1>Coś poszło nie tak</h1>
          <p className="lead">Odśwież stronę albo spróbuj za chwilę.</p>
          {/* A full load on purpose: what broke should not stay behind in the page. */}
          <p><button type="button" className="primary" onClick={() => window.location.reload()}>Odśwież</button></p>
        </main>
      </body>
    </html>
  );
}
