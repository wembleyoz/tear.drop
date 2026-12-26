// /api/trpc: the tRPC procedures (lib/trpc/router.ts), for this site's own pages.

import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { currentUser } from "@/lib/auth/session";
import * as records from "@/lib/db/practice";
import { foreignOrigin, PRIVATE, sameOrigin } from "@/lib/guard";
import { logFailure } from "@/lib/log";
import { appRouter } from "@/lib/trpc/router";

async function handle(request: Request): Promise<Response> {
  // Before tRPC, which would catch it: reading the session may interrupt prerendering, see currentUser().
  const user = await currentUser();
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: request,
    router: appRouter,
    createContext: () => ({ userId: user?.id ?? null, records }),
    responseMeta: () => ({ headers: PRIVATE }),
    onError: ({ path, error }) => {
      if (error.code === "INTERNAL_SERVER_ERROR") logFailure(`trpc ${path ?? ""}`, error.cause);
    },
  });
}

export const GET = handle;

export async function POST(request: Request) {
  return sameOrigin(request) ? handle(request) : foreignOrigin();
}
