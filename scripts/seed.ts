import { definitions } from "../db/schema";
import { seedDefinitions } from "../lib/seed-data";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const { db, isRemoteDatabase } = await import("../db");

const stamp = new Date().toISOString();
await db.transaction(async (tx) => {
  for (const item of seedDefinitions) {
    await tx
      .insert(definitions)
      .values({
        id: item.id,
        kind: item.kind,
        name: item.name,
        description: item.description,
        data: JSON.stringify(item),
        archived: false,
        createdAt: stamp,
        updatedAt: stamp,
      })
      .onConflictDoNothing();
  }
});
console.log(
  `Seeded ${seedDefinitions.length} definitions into the ${isRemoteDatabase ? "Turso" : "local"} database; existing content was preserved.`,
);
