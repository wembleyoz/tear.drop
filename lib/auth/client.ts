"use client";

// Neon Auth in the browser. It talks only to this site's own /api/auth.

import { createAuthClient } from "@neon/auth/next";

export const authClient = createAuthClient();
