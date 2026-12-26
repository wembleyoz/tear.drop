// Application-side encryption of private content: tear sentences and conversation payloads.
// AES-256-GCM with a fresh random IV for every value. The key lives only in TEARDROP_DATA_KEY, so
// the database never holds this content in clear text. Losing the key makes the content unreadable.
//
// The context string is authenticated but not stored. It names the place the value belongs to
// (for example the owner and the row), so a value copied to another place does not open there.

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { config } from "./config";

/** An encrypted value, ready to be stored. */
export type Sealed = string & { readonly __brand: "Sealed" };

const ALGORITHM = "aes-256-gcm";
const FORMAT = "v1";
const IV_BYTES = 12;
const TAG_BYTES = 16;

export function seal(plain: string, context: string): Sealed {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, config.dataKey(), iv, { authTagLength: TAG_BYTES });
  cipher.setAAD(Buffer.from(context, "utf8"));
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const parts = [iv, cipher.getAuthTag(), body].map((part) => part.toString("base64url"));
  return [FORMAT, ...parts].join(".") as Sealed;
}

// The contexts of the stored values: whose it is, and which row.
export const tearContext = (userId: string, tearId: string) => `tear:${userId}:${tearId}`;
export const itemContext = (conversationId: string, position: number) => `item:${conversationId}:${position}`;
export const titleContext = (userId: string, conversationId: string) => `title:${userId}:${conversationId}`;
export const recognizedContext = (userId: string, tearId: string) => `recognized:${userId}:${tearId}`;
export const practiceContext = (userId: string, entryId: string) => `practice:${userId}:${entryId}`;

/** Throws when the value was changed, belongs to another context or was sealed with another key.
 *  The error never carries any of the content. */
export function unseal(sealed: string, context: string): string {
  const [format, iv, tag, body, ...rest] = sealed.split(".");
  if (format !== FORMAT || !iv || !tag || body === undefined || rest.length) {
    throw new Error("Unreadable sealed value");
  }
  const decipher = createDecipheriv(ALGORITHM, config.dataKey(), Buffer.from(iv, "base64url"), {
    authTagLength: TAG_BYTES,
  });
  decipher.setAAD(Buffer.from(context, "utf8"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(body, "base64url")), decipher.final()]).toString("utf8");
}
