// Whether the signed-in account is one the daily counts leave out (TEARDROP_UNCOUNTED_USERS): the
// author's own visits are not counted as people coming in.

import { config } from "../config";
import { optionalUser } from "./session";

/** True only for a listed account that is signed in. Without the list nothing is asked; a sign-in
 *  service that cannot answer counts as no, so a real visit is never lost from the counts. */
export async function uncountedVisitor(): Promise<boolean> {
  const ids = config.uncountedUsers();
  if (!ids.length) return false;
  const user = await optionalUser().catch(() => null);
  return !!user && ids.includes(user.id);
}

/** Response header that tells the browser it belongs to such an account, so it stops reporting. */
export const UNCOUNTED_HEADER = "X-Teardrop-Uncounted";
