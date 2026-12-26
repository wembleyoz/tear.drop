"use client";

// The browser's side of /api/trpc. Only the router's type comes here, none of its code.

import { createTRPCClient, httpLink, TRPCClientError } from "@trpc/client";
import type { AppRouter } from "./router";

const WAIT_MS = 15_000;

export const api = createTRPCClient<AppRouter>({
  links: [
    httpLink({
      url: "/api/trpc",
      fetch: (url, options) => fetch(url, { ...options, cache: "no-store", signal: AbortSignal.timeout(WAIT_MS) } as RequestInit),
    }),
  ],
});

/** The code of the server's refusal, or an empty string when it did not answer. */
export const codeOf = (error: unknown): string =>
  error instanceof TRPCClientError ? ((error as TRPCClientError<AppRouter>).data?.code ?? "") : "";
