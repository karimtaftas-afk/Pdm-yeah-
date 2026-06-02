import { pgTable, serial, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const trackedGamesTable = pgTable("tracked_games", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  channelId: text("channel_id").notNull(),
  universeId: text("universe_id").notNull(),
  placeId: text("place_id").notNull(),
  gameTitle: text("game_title").notNull(),
  ownerName: text("owner_name").notNull(),
  ownerType: text("owner_type").notNull().default("User"),
  thumbnailUrl: text("thumbnail_url"),
  lastPlayerCount: integer("last_player_count").default(0).notNull(),
  lastFavoriteCount: integer("last_favorite_count").default(0).notNull(),
  lastLikeCount: integer("last_like_count").default(0).notNull(),
  alertRoleId: text("alert_role_id"),
  alertThreshold: integer("alert_threshold"),
  alertTriggered: boolean("alert_triggered").default(false).notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTrackedGameSchema = createInsertSchema(trackedGamesTable).omit({ id: true, createdAt: true });
export type InsertTrackedGame = z.infer<typeof insertTrackedGameSchema>;
export type TrackedGame = typeof trackedGamesTable.$inferSelect;
