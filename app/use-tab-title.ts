"use client";

// A name that only the browser knows, such as a saved conversation's, in the tab's title. The page's
// own metadata stays as it is until the name arrives.

import { useEffect } from "react";

export function useTabTitle(name: string | null | undefined) {
  useEffect(() => {
    if (!name) return;
    const before = document.title;
    // The same shape as the template in layout.tsx.
    const mine = `${name} · Teardrop`;
    document.title = mine;
    // Only if the title is still ours: a page opened meanwhile has already set its own.
    return () => {
      if (document.title === mine) document.title = before;
    };
  }, [name]);
}
