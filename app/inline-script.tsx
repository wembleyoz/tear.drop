"use client";

// A script the browser runs as it reads the page, before React wakes it up. The two types follow
// Next's guide "Preventing flash before hydration": only the server's copy is meant to run.

export default function InlineScript({ code }: { code: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: code }}
    />
  );
}
