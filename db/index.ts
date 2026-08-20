import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

const localPath = path.join(process.cwd(), "data", "battle-lab.db");
const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
const tursoToken = process.env.TURSO_AUTH_TOKEN?.trim();

if ((tursoUrl && !tursoToken) || (!tursoUrl && tursoToken)) {
  throw new Error(
    "Turso configuration is incomplete. Set both TURSO_DATABASE_URL and TURSO_AUTH_TOKEN, or leave both unset to use local SQLite.",
  );
}

const databaseUrl = tursoUrl || process.env.DATABASE_URL?.trim() || `file:${localPath}`;

if (databaseUrl.startsWith("file:")) {
  const filePath = databaseUrl.slice("file:".length);
  fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
}

const globalForDb = globalThis as unknown as { libsqlClient?: Client };
export const client = globalForDb.libsqlClient ?? createClient({
  url: databaseUrl,
  authToken: tursoToken || undefined,
});

if (process.env.NODE_ENV !== "production") globalForDb.libsqlClient = client;

export const db = drizzle(client, { schema });
export const isRemoteDatabase = !databaseUrl.startsWith("file:");
