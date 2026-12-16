"use client";

// What the side menu holds: the saved conversations, the other pages and the account.

import { CalendarDays, ChevronUp, Droplet, History as HistoryIcon, Layers, Settings, Shield, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { authClient } from "@/lib/auth/client";
import type { ConversationSummary } from "@/lib/records";
import { CHAT_PATH } from "./card-links";
import { keepMenuUnfolded, useCurrentConversation, useDataRevision, useHistoryRevision, useMenuUnfolded } from "./chat-storage";
import { groupByDay } from "./dates";
import Drop from "./drop";
import Install from "./install";
import { useAccountRecord } from "./use-account-record";

type NavProps = {
  href: string;
  children: ReactNode;
  className?: string;
  /** A saved conversation's id: its link is also current while that conversation is in the chat. */
  conversation?: string;
};

/** A link that knows whether its page is the one on screen. The address of some pages is known only
 *  in the browser, hence the plain link until then. */
function NavLink({ conversation, ...props }: NavProps) {
  return (
    <Suspense fallback={<Link {...props} />}>
      <Current conversation={conversation} {...props} />
    </Suspense>
  );
}

function Current({ conversation, ...props }: NavProps) {
  const path = usePathname();
  const inChat = useCurrentConversation();
  const here = path === props.href || (conversation !== undefined && path === CHAT_PATH && inChat === conversation);
  return <Link {...props} aria-current={here ? "page" : undefined} />;
}

export function History() {
  const { data: session, isPending } = authClient.useSession();
  return (
    <nav className="history" aria-labelledby="history-title">
      <h2 id="history-title">Historia rozmów</h2>
      {isPending ? (
        <p className="note">Chwila…</p>
      ) : session ? (
        <Saved key={session.user.id} />
      ) : (
        <p className="note">Po zalogowaniu i włączeniu zapisu rozmowy będą zostawać tutaj.</p>
      )}
    </nav>
  );
}

function Saved() {
  const version = `${useDataRevision()} ${useHistoryRevision()}`;
  const { data, problem, retry } = useAccountRecord<{ conversations: ConversationSummary[] }>(
    "/api/conversations",
    version,
  );
  if (problem) {
    return (
      <>
        <p className="note">Nie udało się wczytać historii.</p>
        <button type="button" className="quiet small" onClick={retry}>Spróbuj jeszcze raz</button>
      </>
    );
  }
  if (!data) return <p className="note">Chwila…</p>;
  if (!data.conversations.length) {
    return (
      <p className="note">
        Nie ma jeszcze zapisanych rozmów. Trafiają tu, gdy <Link href="/ustawienia">zapis jest włączony</Link>.
      </p>
    );
  }
  return (
    <div className="entries">
      {groupByDay(data.conversations).map((group) => (
        <section key={group.label}>
          <h3>{group.label}</h3>
          <ul>
            {group.entries.map(({ item, when }) => (
              <li key={item.id}>
                <NavLink href={`/rozmowy/${item.id}`} conversation={item.id} className="entry">
                  {/* The headings already say when; only a conversation without a name is told by its moment. */}
                  <span className="name">{item.title ?? when}</span>
                  {item.hasTear && (
                    <>
                      <Drop className="mini" />
                      <span className="sr-only">, ze łzą</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** The menu as the table of contents of a personal book: one's own way first (tears,
 *  conversations, Light), then the card of the day, the one page that changes every day. The rest
 *  (the deck and the practical pages) waits folded above a quiet arrow. The conversation itself is
 *  the "Nowa rozmowa" button above.
 *  Groups are parted by thin lines, without headings. */
export function MenuLinks() {
  const { data: session } = authClient.useSession();
  return (
    <nav className="links" aria-label="Strony">
      <NavLink href="/lzy">
        <Droplet aria-hidden="true" />
        Twoje łzy
      </NavLink>
      {session && (
        <NavLink href="/rozmowy">
          <HistoryIcon aria-hidden="true" />
          Pamiętnik
        </NavLink>
      )}
      <NavLink href="/swiatlo">
        <Sparkles aria-hidden="true" />
        Mapa Światła
      </NavLink>
      <div className="links-sep" aria-hidden="true" />
      <NavLink href="/karta-dnia">
        <CalendarDays aria-hidden="true" />
        Karta dnia
      </NavLink>
      {/* The address is known only at request time on some pages, hence the folded fallback. */}
      <Suspense fallback={<Folded signedIn={Boolean(session)} path={null} />}>
        <FoldedHere signedIn={Boolean(session)} />
      </Suspense>
    </nav>
  );
}

/** The pages under the arrow. On one of them the fold opens by itself, so the menu shows where one is. */
const FOLDED_PAGES = ["/talia", "/ustawienia", "/prywatnosc"];

function FoldedHere({ signedIn }: { signedIn: boolean }) {
  return <Folded signedIn={signedIn} path={usePathname()} />;
}

/** Folded by default. The person's own choice is kept in this browser (chat-storage.ts); opening by
 *  itself on one of the folded pages is not a choice and is not kept. */
function Folded({ signedIn, path }: { signedIn: boolean; path: string | null }) {
  const inside = path !== null && FOLDED_PAGES.includes(path);
  const kept = useMenuUnfolded();
  const [here, setHere] = useState(inside);
  const [seen, setSeen] = useState(path);
  if (path !== seen) {
    setSeen(path);
    if (inside) setHere(true);
  }
  const open = kept || here;

  function toggle() {
    if (open) setHere(false);
    keepMenuUnfolded(!open);
  }
  return (
    <>
      <div id="links-folded" className="links-folded" hidden={!open}>
        <NavLink href="/talia">
          <Layers aria-hidden="true" />
          Talia
        </NavLink>
        <div className="links-sep" aria-hidden="true" />
        {signedIn && (
          <NavLink href="/ustawienia" className="admin">
            <Settings aria-hidden="true" />
            Ustawienia
          </NavLink>
        )}
        <NavLink href="/prywatnosc" className="admin">
          <Shield aria-hidden="true" />
          Prywatność
        </NavLink>
        <Install />
      </div>
      {/* Under the folded links, not above them: the menu sits at the bottom of the rail, so the
          links unfold upwards and the arrow stays under the finger. It points to where they appear. */}
      <button
        type="button"
        className="links-more"
        aria-label="Więcej"
        aria-expanded={open}
        aria-controls="links-folded"
        onClick={toggle}
      >
        <ChevronUp aria-hidden="true" />
      </button>
    </>
  );
}

export function AccountCorner() {
  const { data: session, isPending } = authClient.useSession();
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setFailed(false);
    try {
      const { error } = await authClient.signOut();
      if (error) throw error;
    } catch {
      setFailed(true);
    }
  }

  if (isPending) return <div className="account" />;
  return (
    <div className="account">
      {session ? (
        <>
          <span className="email" title={session.user.email}>{session.user.email}</span>
          <button type="button" className="quiet small" onClick={signOut}>Wyloguj</button>
        </>
      ) : (
        <Link href="/logowanie" className="signin">Zaloguj</Link>
      )}
      {failed && <p className="problem" role="alert">Nie udało się wylogować. Spróbuj jeszcze raz.</p>}
    </div>
  );
}
