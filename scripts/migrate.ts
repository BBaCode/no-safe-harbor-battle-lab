import fs from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const { client, isRemoteDatabase } = await import("../db");

const file = path.join(process.cwd(), "drizzle", "0000_initial.sql");
const statements = fs
  .readFileSync(file, "utf8")
  .split("--> statement-breakpoint")
  .map((statement) => statement.trim())
  .filter(Boolean);

await client.batch(statements, "write");
if (!isRemoteDatabase) await client.execute("PRAGMA optimize");
console.log(
  `${isRemoteDatabase ? "Turso" : "Local"} database migrated without replacing existing data.`,
);
