// Neon Auth on the server: session reading and the proxy behind /api/auth.

import { createNeonAuth } from "@neon/auth/next/server";
import { config } from "../config";

const create = () =>
  createNeonAuth({
    baseUrl: config.authBaseUrl(),
    cookies: { secret: config.authCookieSecret() },
  });

let instance: ReturnType<typeof create> | undefined;

/** Created on first use, so builds and the public chat do not need the auth settings. */
export const auth = () => (instance ??= create());
