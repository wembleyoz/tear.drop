// Neon Auth keeps its tables in the neon_auth schema of the same database. The application only
// reads a person's own rows there and deletes them with the account. The schema is Neon's, so it is
// not part of schema.ts and no migration of ours touches it.

import { sql } from "drizzle-orm";
import { db, type Transaction } from "./client";

/** Whether the account still exists, holding it in place until the transaction ends. A deleted
 *  account can still show a valid sign-in cookie for a few minutes, and must not gain new rows. */
export async function holdAccount(tx: Transaction, userId: string): Promise<boolean> {
  const found = await tx.execute(sql`select 1 from neon_auth."user" where id = ${userId}::uuid for key share`);
  return found.rows.length > 0;
}

/** Deletes the account. Its sign-in sessions and linked logins go with it (ON DELETE CASCADE). */
export async function removeAccount(tx: Transaction, userId: string, email: string): Promise<void> {
  const address = email.toLowerCase();
  // Codes that were sent to this address and not used yet.
  await tx.execute(sql`
    delete from neon_auth.verification
    where lower(identifier) in (${address}, ${`sign-in-otp-${address}`},
      ${`email-verification-otp-${address}`}, ${`forget-password-otp-${address}`})`);
  await tx.execute(sql`delete from neon_auth."user" where id = ${userId}::uuid`);
}

export type AccountRecord = {
  profile: Record<string, unknown> | null;
  signIns: Record<string, unknown>[];
};

/** What Neon Auth holds about this person, without any secrets. */
export async function readAccount(userId: string): Promise<AccountRecord> {
  const profile = await db().execute(sql`
    select id, email, name, "createdAt" as created_at from neon_auth."user" where id = ${userId}::uuid`);
  const signIns = await db().execute(sql`
    select "createdAt" as created_at, "expiresAt" as expires_at, "ipAddress" as ip_address, "userAgent" as user_agent
    from neon_auth.session where "userId" = ${userId}::uuid order by "createdAt"`);
  return { profile: profile.rows[0] ?? null, signIns: signIns.rows };
}
