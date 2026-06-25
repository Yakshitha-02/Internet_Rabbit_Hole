import { pgTable, text, serial, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const savedMapsTable = pgTable("saved_maps", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  rootTopic: text("root_topic"),
  shareToken: text("share_token").unique(),
  graphData: jsonb("graph_data").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSavedMapSchema = createInsertSchema(savedMapsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSavedMap = z.infer<typeof insertSavedMapSchema>;
export type SavedMap = typeof savedMapsTable.$inferSelect;
