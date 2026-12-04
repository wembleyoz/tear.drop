"use client";

// Saved conversations belong to an account, so these pages ask for one.

import Link from "next/link";
import type { ReactNode } from "react";
import { authClient } from "@/lib/auth/client";

export default function SignedIn({ children }: { children: ReactNode }) {
  const { data: session, isPending } = authClient.useSession();
  if (isPending) return <p className="lead">Chwila…</p>;
  if (!session) {
    return (
      <div className="form">
        <p className="lead">Zapisane rozmowy są dostępne po zalogowaniu.</p>
        <Link href="/logowanie">Zaloguj</Link>
      </div>
    );
  }
  // Keyed by account, so that nothing of one account is left on screen for the next.
  return <div key={session.user.id}>{children}</div>;
}
