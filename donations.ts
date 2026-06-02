import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const donationsTable = pgTable("donations", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  donorId: text("donor_id").notNull(),
  donorUsername: text("donor_username").notNull(),
  donorAvatar: text("donor_avatar"),
  recipientId: text("recipient_id").notNull(),
  recipientUsername: text("recipient_username").notNull(),
  recipientAvatar: text("recipient_avatar"),
  amount: integer("amount").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertDonationSchema = createInsertSchema(donationsTable).omit({ id: true });
export type InsertDonation = z.infer<typeof insertDonationSchema>;
export type Donation = typeof donationsTable.$inferSelect;
