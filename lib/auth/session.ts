// Who is asking, for route handlers. The user id used in any query comes from here, from the
// session cookie checked on the server, and never from anything else the browser sends.

import { cookies } from "next/headers";
import { auth } from "./server";

export type User = { id: string; email: string };

const WAIT_MS = 5000;

/** The signed-in user, or null without a session. Throws when the sign-in service cannot answer,
 *  so that a failure is not mistaken for being signed out. The session is cached in a signed cookie
 *  for a few minutes. `fresh` asks the service itself, for what cannot be undone. */
export async function currentUser({ fresh = false } = {}): Promise<User | null> {
  // Read the cookies here first, outside any try block. With Cache Components this is what tells
  // Next.js that the answer depends on the request, and Neon Auth would otherwise swallow it.
  await cookies();
  const { data, error } = await auth().getSession(fresh ? { query: { disableCookieCache: "true" } } : undefined);
  if (error && error.status !== 401) throw new Error(`Sign-in service answered ${error.status}`);
  const user = data?.user;
  return user ? { id: user.id, email: user.email } : null;
}

/** Removes the sign-in cookies, for an account that no longer exists. */
export async function forgetSignIn(): Promise<void> {
  const jar = await cookies();
  for (const { name } of jar.getAll()) {
    if (name.includes("neon-auth")) {
      jar.set({ name, value: "", maxAge: 0, path: "/", httpOnly: true, secure: true, sameSite: "lax" });
    }
  }
}

/** For routes the chat goes through: a visitor without sign-in cookies costs nothing here, and a
 *  slow sign-in service is not waited for long. Throws like currentUser(). */
export async function optionalUser(): Promise<User | null> {
  const jar = await cookies();
  if (!jar.getAll().some((cookie) => cookie.name.includes("neon-auth"))) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLong = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Sign-in service took too long")), WAIT_MS);
  });
  try {
    return await Promise.race([currentUser(), tooLong]);
  } finally {
    clearTimeout(timer);
  }
}
