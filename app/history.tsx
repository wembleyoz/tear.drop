"use client";

// What the side menu holds: the saved conversations, the other pages and the account.

import { CalendarDays, ChevronUp, Droplet, Flower, History as HistoryIcon, Layers, Settings, Shield, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { authClient } from "@/lib/auth/client";
import type { ConversationSummary } from "@/lib/records";
import { CHAT_PATH } from "./card-links";
import { keepMenuUnfolded, markDataChanged, touchHistory, useCurrentConversation, useDataRevision, useHistoryRevision, useMenuUnfolded } from "./chat-storage";
import ConfirmDelete from "./confirm-delete";
import { groupByDay } from "./dates";
import Drop from "./drop";
import Install from "./install";
import { requestDeletion, useAccountRecord } from "./use-account-record";
import { useTabTitle } from "./use-tab-title";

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
  const { data, problem, change, retry } = useAccountRecord<{ conversations: ConversationSummary[] }>(
    "/api/conversations",
    version,
  );
  const [done, setDone] = useState("");
  const [failed, setFailed] = useState("");
  const line = useRef<HTMLParagraphElement>(null);

  // The deleted row took its buttons with it, so the focus moves to the line that says so. Once:
  // the menu stays on screen, and later changes of the list must not pull the focus out of the chat.
  const justRemoved = useRef(false);
  const count = data?.conversations.length;
  useEffect(() => {
    if (done && justRemoved.current) line.current?.focus();
    justRemoved.current = false;
  }, [done, count]);

  // Which rows are removed from here, and what else has to hear about it (the chat, the pages).
  const router = useRouter();
  const path = usePathname();
  const inChat = useCurrentConversation();
  // The tab's title names the conversation on screen, in the chat or open to read. It is set here
  // because this list knows the names, the chat does not, and it reads them again after a rename.
  const shown = path === CHAT_PATH ? inChat : /^\/rozmowy\/([^/]+)$/.exec(path)?.[1];
  useTabTitle(data?.conversations.find((c) => c.id === shown)?.title);

  async function remove(id: string) {
    setDone("");
    setFailed("");
    const error = await requestDeletion(`/api/conversations/${id}`);
    if (error) {
      setFailed(error);
      return false;
    }
    justRemoved.current = true;
    change((before) => before && { conversations: before.conversations.filter((c) => c.id !== id) });
    // Another conversation on screen stays as it is: it must not be read again in the middle of a reply.
    if (path === CHAT_PATH && inChat !== id) touchHistory();
    else markDataChanged();
    if (path === `/rozmowy/${id}`) router.push("/rozmowy");
    setDone("Rozmowa usunięta.");
    return true;
  }

  if (problem) {
    return (
      <>
        <p className="note">Nie udało się wczytać historii.</p>
        <button type="button" className="quiet small" onClick={retry}>Spróbuj jeszcze raz</button>
      </>
    );
  }
  if (!data) return <p className="note">Chwila…</p>;
  return (
    <>
      <p ref={line} tabIndex={-1} className="sr-only" role="status">{done}</p>
      {failed && <p className="note" role="alert">{failed}</p>}
      {data.conversations.length === 0 ? (
        <p className="note">
          Nie ma jeszcze zapisanych rozmów. Trafiają tu, gdy <Link href="/ustawienia">zapis jest włączony</Link>.
        </p>
      ) : (
        <div className="entries">
          {groupByDay(data.conversations).map((group) => (
            <section key={group.label}>
              <h3>{group.label}</h3>
              <ul>
                {group.entries.map(({ item, when }) => (
                  <Entry key={item.id} item={item} when={when} onRemove={() => remove(item.id)} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

/** One row of the history: a drop before the name of a conversation that came to a tear, and a bin
 *  that shows on hover (always on a touch screen) and asks before it deletes. */
function Entry({ item, when, onRemove }: { item: ConversationSummary; when: string; onRemove: () => Promise<boolean> }) {
  const name = useId();
  const kept = item.hasTear ? " Łzy z niej zostaną na stronie „Twoje łzy”." : "";
  return (
    <li>
      <NavLink href={`/rozmowy/${item.id}`} conversation={item.id} className="entry">
        {item.hasTear && <Drop className="mini" />}
        {/* The headings already say when; only a conversation without a name is told by its moment. */}
        <span className="name" id={name}>{item.title ?? when}</span>
        {item.hasTear && <span className="sr-only">, ze łzą</span>}
      </NavLink>
      <ConfirmDelete
        label="Usuń rozmowę"
        icon={<Trash2 aria-hidden="true" />}
        about={name}
        question={`Usunąć tę rozmowę razem z jej zapisem po stronie Anthropic?${kept} Tego nie da się cofnąć.`}
        keep="Zostaw"
        confirm="Usuń rozmowę"
        onConfirm={onRemove}
      />
    </li>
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
      <NavLink href="/cwiczenia">
        <Flower aria-hidden="true" />
        Trening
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
