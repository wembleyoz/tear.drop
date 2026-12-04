// drizzle-kit settings. Migrations run over the direct connection (DATABASE_URL_UNPOOLED), because
// the pooler works in transaction mode. Locally that is the Neon development branch (.env.local).

import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

loadEnvConfig(process.cwd(), true);

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED! },
});
