import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { configurations, definitions, playtests } from "@/db/schema";
import { definitionSchema, importSchema, snapshotSchema } from "./validation";
import type { ContentKind, Definition, EncounterSnapshot } from "./types";

const now = () => new Date().toISOString();

export async function listDefinitions(
  includeArchived = false,
): Promise<(Definition & { archived?: boolean })[]> {
  const rows = includeArchived
    ? await db.select().from(definitions)
    : await db
        .select()
        .from(definitions)
        .where(eq(definitions.archived, false));

  return rows.map(
    (row) =>
      ({
        ...definitionSchema.parse(JSON.parse(row.data)),
        archived: row.archived,
      }) as Definition & { archived?: boolean },
  );
}

export async function getDefinition(id: string) {
  const row = await db
    .select()
    .from(definitions)
    .where(eq(definitions.id, id))
    .get();
  return row
    ? (definitionSchema.parse(JSON.parse(row.data)) as Definition)
    : null;
}

export async function saveDefinition(input: unknown, previousId?: string) {
  const parsed = definitionSchema.parse(input) as Definition;
  const stamp = now();

  await db.transaction(async (tx) => {
    if (previousId && previousId !== parsed.id) {
      await tx.delete(definitions).where(eq(definitions.id, previousId));
    }

    await tx
      .insert(definitions)
      .values({
        id: parsed.id,
        kind: parsed.kind,
        name: parsed.name,
        description: parsed.description,
        data: JSON.stringify(parsed),
        archived: false,
        createdAt: stamp,
        updatedAt: stamp,
      })
      .onConflictDoUpdate({
        target: definitions.id,
        set: {
          kind: parsed.kind,
          name: parsed.name,
          description: parsed.description,
          data: JSON.stringify(parsed),
          archived: false,
          updatedAt: stamp,
        },
      });
  });

  return parsed;
}

export async function archiveDefinition(id: string) {
  await db
    .update(definitions)
    .set({ archived: true, updatedAt: now() })
    .where(eq(definitions.id, id));
}

export async function deleteDefinition(id: string) {
  await db.delete(definitions).where(eq(definitions.id, id));
}

export async function listConfigurations() {
  const rows = await db
    .select()
    .from(configurations)
    .orderBy(desc(configurations.updatedAt));

  return rows.map((row) => ({
    ...row,
    tags: JSON.parse(row.tags),
    snapshot: snapshotSchema.parse(JSON.parse(row.snapshot)),
  }));
}

export async function getConfiguration(id: string) {
  const row = await db
    .select()
    .from(configurations)
    .where(eq(configurations.id, id))
    .get();

  return row
    ? {
        ...row,
        tags: JSON.parse(row.tags),
        snapshot: snapshotSchema.parse(JSON.parse(row.snapshot)),
        playtests: await listPlaytests(id),
      }
    : null;
}

export async function saveConfiguration(input: {
  id?: string;
  snapshot: unknown;
  notes?: string;
}) {
  const snapshot = snapshotSchema.parse(input.snapshot) as EncounterSnapshot;
  const id = input.id ?? crypto.randomUUID();
  const stamp = now();

  await db
    .insert(configurations)
    .values({
      id,
      name: snapshot.name,
      description: snapshot.description,
      tags: JSON.stringify(snapshot.tags),
      notes: input.notes ?? snapshot.notes ?? "",
      snapshot: JSON.stringify(snapshot),
      createdAt: stamp,
      updatedAt: stamp,
    })
    .onConflictDoUpdate({
      target: configurations.id,
      set: {
        name: snapshot.name,
        description: snapshot.description,
        tags: JSON.stringify(snapshot.tags),
        notes: input.notes ?? snapshot.notes ?? "",
        snapshot: JSON.stringify(snapshot),
        updatedAt: stamp,
      },
    });

  return getConfiguration(id);
}

export async function deleteConfiguration(id: string) {
  await db.delete(configurations).where(eq(configurations.id, id));
}

export async function importConfiguration(input: unknown) {
  const parsed = importSchema.parse(input);
  return saveConfiguration({ snapshot: parsed.configuration });
}

export async function listPlaytests(configurationId?: string) {
  const rows = configurationId
    ? await db
        .select()
        .from(playtests)
        .where(eq(playtests.configurationId, configurationId))
        .orderBy(desc(playtests.createdAt))
    : await db.select().from(playtests).orderBy(desc(playtests.createdAt));

  return rows.map((row) => ({
    ...row,
    snapshot: snapshotSchema.parse(JSON.parse(row.snapshot)),
  }));
}

export async function savePlaytest(input: {
  configurationId?: string;
  outcome: "victory" | "defeat";
  turnCount: number;
  funRating?: number;
  notes?: string;
  snapshot: unknown;
}) {
  const snapshot = snapshotSchema.parse(input.snapshot);
  if (
    input.funRating != null &&
    (input.funRating < 1 || input.funRating > 5)
  ) {
    throw new Error("Fun rating must be between 1 and 5.");
  }

  const id = crypto.randomUUID();
  await db.insert(playtests).values({
    id,
    configurationId: input.configurationId,
    outcome: input.outcome,
    turnCount: input.turnCount,
    funRating: input.funRating,
    notes: input.notes ?? "",
    snapshot: JSON.stringify(snapshot),
    createdAt: now(),
  });
  return id;
}

export async function buildSnapshot(input: {
  name: string;
  description?: string;
  tags?: string[];
  notes?: string;
  seed: string;
  playerId: string;
  deck: Record<string, number>;
  crewIds: string[];
  relicIds: string[];
  consumableIds: string[];
  enemyIds: string[];
  startingHp?: number;
  currentHp?: number;
  energyOverride?: number;
  handSizeOverride?: number;
}): Promise<EncounterSnapshot> {
  const all = await listDefinitions();
  const byId = new Map(all.map((definition) => [definition.id, definition]));
  const player = byId.get(input.playerId);
  if (!player || player.kind !== "player") {
    throw new Error("Select a valid player.");
  }

  const pick = <K extends ContentKind>(ids: string[], kind: K) =>
    ids.map((id) => {
      const definition = byId.get(id);
      if (!definition || definition.kind !== kind) {
        throw new Error(`Missing ${kind}: ${id}`);
      }
      return definition;
    });

  const deck = Object.entries(input.deck).flatMap(([id, count]) =>
    Array.from({ length: count }, () => pick([id], "card")[0]),
  );
  if (!deck.length) throw new Error("Deck must contain at least one card.");

  return snapshotSchema.parse({
    version: 1,
    name: input.name || "Untitled experiment",
    description: input.description ?? "",
    tags: input.tags ?? [],
    notes: input.notes,
    seed: input.seed,
    rules: {
      blockExpires: "ownerTurnStart",
      debuffsTick: "ownerTurnEnd",
    },
    startingHp: input.startingHp ?? player.maxHp,
    currentHp: input.currentHp ?? input.startingHp ?? player.maxHp,
    energyOverride: input.energyOverride,
    handSizeOverride: input.handSizeOverride,
    player,
    deck,
    crew: pick(input.crewIds, "crew"),
    relics: pick(input.relicIds, "relic"),
    consumables: pick(input.consumableIds, "consumable"),
    enemies: pick(input.enemyIds, "enemy"),
    sourceIds: {
      player: input.playerId,
      deck: input.deck,
      crew: input.crewIds,
      relics: input.relicIds,
      consumables: input.consumableIds,
      enemies: input.enemyIds,
    },
  }) as EncounterSnapshot;
}
