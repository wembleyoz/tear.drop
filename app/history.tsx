"use client";

// What the side menu holds: the saved conversations, the other pages and the account.

import { CalendarDays, Droplet, History as HistoryIcon, Layers, Settings, Shield, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { authClient } from "@/lib/auth/client";
import type { ConversationSummary } from "@/lib/records";
import { CHAT_PATH } from "./card-links";
import { useCurrentConversation, useDataRevision, useHistoryRevision } from "./chat-storage";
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
                  <span className="name">{item.title ?? item.cardTitle ?? "Rozmowa"}</span>
                  <span className="when">{when}</span>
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

/** The menu as the table of contents of a personal book: one's own way first (tears, Light,
 *  conversations), then the deck to contemplate, and the practical pages last. The conversation
 *  itself is the "Nowa rozmowa" button above.
 *  Groups are parted by thin lines, without headings. */
export function MenuLinks() {
  const { data: session } = authClient.useSession();
  return (
    <nav className="links" aria-label="Strony">
      <NavLink href="/lzy">
        <Droplet aria-hidden="true" />
        Twoje łzy
      </NavLink>
      <NavLink href="/swiatlo">
        <Sparkles aria-hidden="true" />
        Mapa Światła
      </NavLink>
      {session && (
        <NavLink href="/rozmowy">
          <HistoryIcon aria-hidden="true" />
          Twoje rozmowy
        </NavLink>
      )}
      <div className="links-sep" aria-hidden="true" />
      <NavLink href="/karta-dnia">
        <CalendarDays aria-hidden="true" />
        Karta dnia
      </NavLink>
      <NavLink href="/talia">
        <Layers aria-hidden="true" />
        Talia
      </NavLink>
      <div className="links-sep" aria-hidden="true" />
      {session && (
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
    </nav>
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
