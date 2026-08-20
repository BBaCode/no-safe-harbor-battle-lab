import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const definitions = sqliteTable("definitions", {
  id: text("id").primaryKey(), kind: text("kind").notNull(), name: text("name").notNull(),
  description: text("description").notNull().default(""), data: text("data").notNull(),
  archived: integer("archived", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(), updatedAt: text("updated_at").notNull(),
}, (table) => [index("idx_definitions_kind_archived").on(table.kind, table.archived)]);

export const configurations = sqliteTable("configurations", {
  id: text("id").primaryKey(), name: text("name").notNull(), description: text("description").notNull().default(""),
  tags: text("tags").notNull().default("[]"), notes: text("notes").notNull().default(""), snapshot: text("snapshot").notNull(),
  createdAt: text("created_at").notNull(), updatedAt: text("updated_at").notNull(),
}, (table) => [index("idx_configurations_updated_at").on(table.updatedAt)]);

export const playtests = sqliteTable("playtests", {
  id: text("id").primaryKey(), configurationId: text("configuration_id").references(() => configurations.id, { onDelete: "set null" }),
  outcome: text("outcome").notNull(), turnCount: integer("turn_count").notNull(), funRating: integer("fun_rating"),
  notes: text("notes").notNull().default(""), snapshot: text("snapshot").notNull(), createdAt: text("created_at").notNull(),
}, (table) => [index("idx_playtests_configuration_id").on(table.configurationId)]);
