CREATE TABLE IF NOT EXISTS `definitions` (`id` text PRIMARY KEY NOT NULL, `kind` text NOT NULL, `name` text NOT NULL, `description` text DEFAULT '' NOT NULL, `data` text NOT NULL, `archived` integer DEFAULT false NOT NULL, `created_at` text NOT NULL, `updated_at` text NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_definitions_kind_archived` ON `definitions` (`kind`,`archived`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `configurations` (`id` text PRIMARY KEY NOT NULL, `name` text NOT NULL, `description` text DEFAULT '' NOT NULL, `tags` text DEFAULT '[]' NOT NULL, `notes` text DEFAULT '' NOT NULL, `snapshot` text NOT NULL, `created_at` text NOT NULL, `updated_at` text NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_configurations_updated_at` ON `configurations` (`updated_at`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `playtests` (`id` text PRIMARY KEY NOT NULL, `configuration_id` text, `outcome` text NOT NULL, `turn_count` integer NOT NULL, `fun_rating` integer, `notes` text DEFAULT '' NOT NULL, `snapshot` text NOT NULL, `created_at` text NOT NULL, FOREIGN KEY (`configuration_id`) REFERENCES `configurations`(`id`) ON UPDATE no action ON DELETE set null);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_playtests_configuration_id` ON `playtests` (`configuration_id`);
