"use client";

// The frame around every page: the side menu with the history of conversations, and beside it the
// page itself. On a narrow screen, and on the front page at any width, the menu slides in from the left.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { CHAT_PATH } from "./card-links";
import { askForNewChat } from "./chat-storage";
import Drop from "./drop";
import { AccountCorner, History, MenuLinks } from "./history";

/** From this width on the menu stays beside the page, except on the front page. The same number is in globals.css. */
const WIDE = "(min-width: 60rem)";

/** Tells globals.css that this is the front page, where the menu stays tucked away at any width.
 *  On its own in a Suspense: pages with an id in their address learn their path only when asked for. */
function FrontMark() {
  return usePathname() === "/" ? <span hidden data-front /> : null;
}

export default function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  const close = useCallback(() => {
    returnFocus.current = true;
    setOpen(false);
  }, []);

  // The browser's Back closes the menu: beside a wide page there would be no button to close it with.
  useEffect(() => {
    const shut = () => setOpen(false);
    window.addEventListener("popstate", shut);
    return () => window.removeEventListener("popstate", shut);
  }, []);

  // Into the menu when it opens, and back to its button when it closes.
  useEffect(() => {
    if (open) closer.current?.focus();
    else if (returnFocus.current) opener.current?.focus();
    returnFocus.current = false;
  }, [open]);

  // Except on the front page, a window made wide shows the menu anyway, and the page must not stay out of reach.
  useEffect(() => {
    const wide = window.matchMedia(WIDE);
    const settle = () => wide.matches && window.location.pathname !== "/" && setOpen(false);
    wide.addEventListener("change", settle);
    return () => wide.removeEventListener("change", settle);
  }, []);

  function followed(e: MouseEvent) {
    if (open && (e.target as Element).closest("a")) close();
  }

  function onKeyDown(e: KeyboardEvent) {
    if (open && e.key === "Escape") close();
  }

  function beginAgain() {
    setOpen(false);
    if (window.location.pathname !== CHAT_PATH) router.push(CHAT_PATH);
    // After the menu has closed, so that the conversation can take the focus.
    setTimeout(askForNewChat, 0);
  }

  return (
    <div className="shell">
      <Suspense><FrontMark /></Suspense>
      <aside id="menu" className="rail" data-open={open || undefined} aria-label="Menu" onClick={followed} onKeyDown={onKeyDown}>
        <div className="brand">
          <Link href="/">
            <Drop />
            <span>Teardrop</span>
          </Link>
          <button ref={closer} type="button" className="icon close" aria-label="Zamknij menu" onClick={close}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg>
          </button>
        </div>
        <button type="button" className="begin" onClick={beginAgain}>
          <span aria-hidden="true">+</span> Nowa rozmowa
        </button>
        <div className="divider" aria-hidden="true" />
        <History />
        <div className="divider" aria-hidden="true" />
        <MenuLinks />
        <AccountCorner />
      </aside>

      <div className="scrim" data-open={open || undefined} onClick={close} aria-hidden="true" />

      <div className="stage" inert={open}>
        <header className="bar">
          <button
            ref={opener}
            type="button"
            className="icon"
            aria-label="Otwórz menu"
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => setOpen(true)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6.5h14M3 10.5h10M3 14.5h14" /></svg>
          </button>
          <Link href="/" className="wordmark">Teardrop</Link>
          <span />
        </header>
        {children}
      </div>
    </div>
  );
}
