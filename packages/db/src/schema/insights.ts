import {
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { riskLevelEnum, therapyModalityEnum } from "./enums.js";

export const emotionalSnapshots = pgTable("emotional_snapshots", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  sessionId: uuid("session_id"),
  messageId: uuid("message_id"),
  valence: real("valence"),
  arousal: real("arousal"),
  emotions: jsonb("emotions").$type<string[]>(),
  distortions: jsonb("distortions").$type<string[]>(),
  attachmentCues: jsonb("attachment_cues").$type<string[]>(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const moodEntries = pgTable("mood_entries", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  score: real("score").notNull(),
  label: text("label"),
  source: text("source").notNull().default("inferred"),
  sessionId: uuid("session_id"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const safetyEvents = pgTable("safety_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  sessionId: uuid("session_id"),
  riskLevel: riskLevelEnum("risk_level").notNull(),
  categories: jsonb("categories").$type<string[]>(),
  action: text("action").notNull(),
  userContentHash: text("user_content_hash"),
  resourcesShown: jsonb("resources_shown").$type<string[]>(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const orchestrationTraces = pgTable("orchestration_traces", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  sessionId: uuid("session_id").notNull(),
  messageId: uuid("message_id"),
  stages: jsonb("stages").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const insights = pgTable("insights", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  modality: therapyModalityEnum("modality"),
  evidence: jsonb("evidence").$type<{
    noteIds?: string[];
    memoryIds?: string[];
    sessionIds?: string[];
  }>(),
  confidence: real("confidence").default(0.5),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
