import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { seedDefinitions } from "../lib/seed-data";
import { importSchema } from "../lib/validation";

const testPath = path.join(os.tmpdir(), `nsh-battle-lab-${process.pid}.db`);
delete process.env.TURSO_DATABASE_URL;
delete process.env.TURSO_AUTH_TOKEN;
process.env.DATABASE_URL = `file:${testPath}`;

let repo: typeof import("../lib/repository");
let database: typeof import("../db");

beforeAll(async () => {
  database = await import("../db");
  const { definitions } = await import("../db/schema");

  await database.client.batch(
    [
      "CREATE TABLE definitions (id text PRIMARY KEY, kind text NOT NULL, name text NOT NULL, description text NOT NULL DEFAULT '', data text NOT NULL, archived integer NOT NULL DEFAULT 0, created_at text NOT NULL, updated_at text NOT NULL)",
      "CREATE TABLE configurations (id text PRIMARY KEY, name text NOT NULL, description text NOT NULL DEFAULT '', tags text NOT NULL DEFAULT '[]', notes text NOT NULL DEFAULT '', snapshot text NOT NULL, created_at text NOT NULL, updated_at text NOT NULL)",
      "CREATE TABLE playtests (id text PRIMARY KEY, configuration_id text, outcome text NOT NULL, turn_count integer NOT NULL, fun_rating integer, notes text NOT NULL DEFAULT '', snapshot text NOT NULL, created_at text NOT NULL)",
    ],
    "write",
  );

  const stamp = new Date().toISOString();
  await database.db.transaction(async (tx) => {
    for (const definition of seedDefinitions) {
      await tx.insert(definitions).values({
        id: definition.id,
        kind: definition.kind,
        name: definition.name,
        description: definition.description,
        data: JSON.stringify(definition),
        archived: false,
        createdAt: stamp,
        updatedAt: stamp,
      });
    }
  });

  repo = await import("../lib/repository");
});

afterAll(() => {
  database.client.close();
  for (const suffix of ["", "-wal", "-shm"]) {
    try {
      fs.unlinkSync(testPath + suffix);
    } catch {}
  }
});

describe("configuration persistence", () => {
  it("saves and loads a complete snapshot", async () => {
    const snapshot = await repo.buildSnapshot({
      name: "Snapshot test",
      seed: "stable",
      playerId: "cannon-ship",
      deck: { "basic-attack": 2 },
      crewIds: [],
      relicIds: [],
      consumableIds: [],
      enemyIds: ["dinghy-raider"],
    });
    const saved = await repo.saveConfiguration({ snapshot });
    const loaded = await repo.getConfiguration(saved!.id);
    expect(loaded!.snapshot).toEqual(snapshot);
    expect(loaded!.snapshot.deck).toHaveLength(2);
  });

  it("keeps an old snapshot unchanged after referenced content is edited", async () => {
    const snapshot = await repo.buildSnapshot({
      name: "Immutable",
      seed: "stable",
      playerId: "cannon-ship",
      deck: { "basic-attack": 1 },
      crewIds: [],
      relicIds: [],
      consumableIds: [],
      enemyIds: ["dinghy-raider"],
    });
    const saved = await repo.saveConfiguration({ snapshot });
    const attack = await repo.getDefinition("basic-attack");
    await repo.saveDefinition({
      ...attack!,
      description: "CHANGED",
      effects: [{ type: "damage", amount: 999 }],
    });
    const loaded = await repo.getConfiguration(saved!.id);
    expect(loaded!.snapshot.deck[0].description).not.toBe("CHANGED");
    expect(
      (loaded!.snapshot.deck[0].effects[0] as { amount: number }).amount,
    ).toBe(6);
  });

  it("validates imports before writing", async () => {
    expect(
      importSchema.safeParse({
        format: "no-safe-harbor-config",
        exportedAt: new Date().toISOString(),
        configuration: { version: 1 },
      }).success,
    ).toBe(false);
    const before = (await repo.listConfigurations()).length;
    await expect(repo.importConfiguration({ format: "wrong" })).rejects.toThrow();
    expect(await repo.listConfigurations()).toHaveLength(before);
  });
});
