// The app's one database client: node-postgres over Neon's pooled connection. On Vercel,
// attachDatabasePool closes idle connections before a function instance is suspended.

import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { config } from "../config";
import * as schema from "./schema";

function connect(): NodePgDatabase<typeof schema> {
  // The time limits keep a database that does not answer from holding up a conversation.
  const pool = new Pool({
    connectionString: config.databaseUrl(),
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: 5000,
    query_timeout: 8000,
  });
  // Neon may close idle connections when its compute scales to zero. Without a listener that
  // would crash the process.
  pool.on("error", (error) => console.error("database pool error:", error.message));
  attachDatabasePool(pool);
  return drizzle({ client: pool, schema });
}

let client: NodePgDatabase<typeof schema> | undefined;

/** Created on first use, so builds and the public chat do not need a database. */
export const db = () => (client ??= connect());

export type Transaction = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];
