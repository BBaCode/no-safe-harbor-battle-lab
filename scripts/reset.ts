import { configurations, definitions, playtests } from "../db/schema";
import { seedDefinitions } from "../lib/seed-data";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const { db, isRemoteDatabase } = await import("../db");

if (process.argv[2] !== "--confirm-destroy-local-data") {
  console.error(
    "Refusing to reset. Re-run with --confirm-destroy-local-data to destroy all content, configurations, and playtests in the configured database.",
  );
  process.exit(1);
}

const stamp = new Date().toISOString();
await db.transaction(async (tx) => {
  await tx.delete(playtests);
  await tx.delete(configurations);
  await tx.delete(definitions);
  for (const item of seedDefinitions) {
    await tx.insert(definitions).values({
      id: item.id,
      kind: item.kind,
      name: item.name,
      description: item.description,
      data: JSON.stringify(item),
      archived: false,
      createdAt: stamp,
      updatedAt: stamp,
    });
  }
});
console.log(
  `${isRemoteDatabase ? "Turso" : "Local"} database reset to seed content.`,
);
