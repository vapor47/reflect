import {
  boolean,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { memoryTypeEnum } from "./enums.js";

export const memoryItems = pgTable("memory_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  type: memoryTypeEnum("type").notNull(),
  content: text("content").notNull(),
  salience: real("salience").notNull().default(0.5),
  pinned: boolean("pinned").notNull().default(false),
  metadata: jsonb("metadata").$type<{
    source?: string;
    themes?: string[];
  }>(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const memoryEmbeddings = pgTable("memory_embeddings", {
  id: uuid("id").primaryKey().defaultRandom(),
  memoryId: uuid("memory_id")
    .notNull()
    .references(() => memoryItems.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull(),
  embedding: text("embedding").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
