import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const guildSettingsTable = pgTable("guild_settings", {
  guildId: text("guild_id").primaryKey(),
  donationChannelId: text("donation_channel_id"),
  nukeEmoji: text("nuke_emoji").default("💣"),
  blimpEmoji: text("blimp_emoji").default("🎈"),
  smiteEmoji: text("smite_emoji").default("⚡"),
  starfallEmoji: text("starfall_emoji").default("🌠"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertGuildSettingsSchema = createInsertSchema(guildSettingsTable);
export type InsertGuildSettings = z.infer<typeof insertGuildSettingsSchema>;
export type GuildSettings = typeof guildSettingsTable.$inferSelect;
