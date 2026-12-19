"use client";

// A name that only the browser knows, such as a saved conversation's, in the tab's title. The page's
// own metadata stays as it is until the name arrives. Only one place may use this at a time: two
// would keep overwriting each other.

import { useEffect } from "react";

export function useTabTitle(name: string | null | undefined) {
  useEffect(() => {
    if (!name) return;
    let theirs = document.title;
    // The same shape as the template in layout.tsx.
    document.title = `${name} · Teardrop`;
    // Read back: the browser tidies the spaces, and comparing with anything else would never settle.
    const mine = document.title;
    // On the way in from another page, the page's own title arrives after this one and replaces it.
    const watch = new MutationObserver(() => {
      if (document.title === mine) return;
      theirs = document.title;
      document.title = mine;
    });
    watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => {
      watch.disconnect();
      // Only if the title is still ours: a page opened meanwhile has already set its own.
      if (document.title === mine) document.title = theirs;
    };
  }, [name]);
}
