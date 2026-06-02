import { pgTable, serial, text, timestamp, unique } from "drizzle-orm/pg-core";

export const embedSettingsTable = pgTable(
  "embed_settings",
  {
    id:               serial("id").primaryKey(),
    guildId:          text("guild_id").notNull(),

    playersUpColor:   text("players_up_color").notNull().default("#00d4ff"),
    playersDownColor: text("players_down_color").notNull().default("#ff4444"),
    playersEmoji:     text("players_emoji").notNull().default("🎮"),

    favoritesColor:   text("favorites_color").notNull().default("#f59e0b"),
    favoritesEmoji:   text("favorites_emoji").notNull().default("⭐"),

    likesColor:       text("likes_color").notNull().default("#22d3ee"),
    likesEmoji:       text("likes_emoji").notNull().default("👍"),

    newColor:         text("new_color").notNull().default("#00ff88"),
    newEmoji:         text("new_emoji").notNull().default("📡"),

    alertColor:       text("alert_color").notNull().default("#ff6600"),

    footerText:       text("footer_text").notNull().default("PD/PDM"),

    emojiPlaying:     text("emoji_playing").notNull().default("🟢"),
    emojiVisits:      text("emoji_visits").notNull().default("🏆"),
    emojiCreator:     text("emoji_creator").notNull().default("👤"),
    emojiMaxPlayers:  text("emoji_max_players").notNull().default("👥"),
    emojiDislikes:    text("emoji_dislikes").notNull().default("👎"),
    emojiAlertTitle:  text("emoji_alert_title").notNull().default("🔔"),
    emojiLink:        text("emoji_link").notNull().default("🔗"),

    updatedAt:        timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [unique("embed_settings_guild_unique").on(t.guildId)],
);

export type EmbedSettings = typeof embedSettingsTable.$inferSelect;
