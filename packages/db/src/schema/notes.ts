import {
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { noteSourceEnum } from "./enums.js";

export const quickNotes = pgTable("quick_notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  source: noteSourceEnum("source").notNull().default("text"),
  content: text("content"),
  transcript: text("transcript"),
  audioPath: text("audio_path"),
  moodTags: jsonb("mood_tags").$type<string[]>(),
  emotionalThemes: jsonb("emotional_themes").$type<string[]>(),
  clusterId: uuid("cluster_id"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const noteClusters = pgTable("note_clusters", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  label: text("label").notNull(),
  description: text("description"),
  noteCount: real("note_count").default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const noteEmbeddings = pgTable("note_embeddings", {
  id: uuid("id").primaryKey().defaultRandom(),
  noteId: uuid("note_id")
    .notNull()
    .references(() => quickNotes.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull(),
  embedding: text("embedding").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
