// Failure logs without content. Database errors carry the query parameters in their message, so
// only the kind of error and its code are written, never the message.

export function logFailure(where: string, error: unknown): void {
  const { name, code, cause } = (error ?? {}) as { name?: string; code?: unknown; cause?: { code?: unknown } };
  const found = code ?? cause?.code;
  console.error(`${where} failed: ${name ?? "unknown error"}${typeof found === "string" ? ` (${found})` : ""}`);
}
