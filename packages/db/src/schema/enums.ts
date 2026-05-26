import { pgEnum } from "drizzle-orm/pg-core";

export const sessionModeEnum = pgEnum("session_mode", [
  "text",
  "voice",
  "mixed",
]);

export const memoryTypeEnum = pgEnum("memory_type", [
  "theme",
  "relationship",
  "goal",
  "distortion",
  "event",
  "preference",
]);

export const noteSourceEnum = pgEnum("note_source", ["text", "voice"]);

export const riskLevelEnum = pgEnum("risk_level", [
  "none",
  "low",
  "moderate",
  "high",
  "critical",
]);

export const therapyModalityEnum = pgEnum("therapy_modality", [
  "cbt",
  "act",
  "mi",
  "eft",
  "mindfulness",
  "general",
]);

export const messageRoleEnum = pgEnum("message_role", [
  "user",
  "assistant",
  "system",
]);
