import { z } from "zod";

export const sessionModeSchema = z.enum(["text", "voice", "mixed"]);
export type SessionMode = z.infer<typeof sessionModeSchema>;

export const memoryTypeSchema = z.enum([
  "theme",
  "relationship",
  "goal",
  "distortion",
  "event",
  "preference",
]);
export type MemoryType = z.infer<typeof memoryTypeSchema>;

export const noteSourceSchema = z.enum(["text", "voice"]);
export type NoteSource = z.infer<typeof noteSourceSchema>;

export const riskLevelSchema = z.enum([
  "none",
  "low",
  "moderate",
  "high",
  "critical",
]);
export type RiskLevel = z.infer<typeof riskLevelSchema>;

export const safetyActionSchema = z.enum([
  "continue",
  "gentle_check_in",
  "crisis_resources",
  "halt_generation",
  "human_escalation_flag",
]);
export type SafetyAction = z.infer<typeof safetyActionSchema>;

export const therapyModalitySchema = z.enum([
  "cbt",
  "act",
  "mi",
  "eft",
  "mindfulness",
  "general",
]);
export type TherapyModality = z.infer<typeof therapyModalitySchema>;

export const messageRoleSchema = z.enum(["user", "assistant", "system"]);
export type MessageRole = z.infer<typeof messageRoleSchema>;

export const sseEventTypeSchema = z.enum([
  "chunk",
  "emotion",
  "memory_used",
  "safety_hold",
  "done",
  "error",
]);
export type SseEventType = z.infer<typeof sseEventTypeSchema>;

export const createSessionSchema = z.object({
  mode: sessionModeSchema.default("text"),
  resumeSessionId: z.string().uuid().optional(),
});

export const sendMessageSchema = z.object({
  content: z.string().min(1).max(16000),
});

export const createNoteSchema = z.object({
  content: z.string().min(1).max(4000).optional(),
  source: noteSourceSchema.default("text"),
  moodTags: z.array(z.string()).optional(),
});

export const updateNoteSchema = z.object({
  content: z.string().min(1).max(4000).optional(),
  moodTags: z.array(z.string()).optional(),
});

export const createMemorySchema = z.object({
  content: z.string().min(1).max(2000),
  type: memoryTypeSchema,
  salience: z.number().min(0).max(1).default(0.5),
  pinned: z.boolean().default(false),
});

export const updateMemorySchema = z.object({
  content: z.string().min(1).max(2000).optional(),
  type: memoryTypeSchema.optional(),
  salience: z.number().min(0).max(1).optional(),
  pinned: z.boolean().optional(),
});

export const memorySearchSchema = z.object({
  query: z.string().min(1).max(500),
  limit: z.number().min(1).max(20).default(10),
});

export interface SseEvent {
  type: z.infer<typeof sseEventTypeSchema>;
  data: unknown;
}

export interface OrchestrationContext {
  userId: string;
  sessionId: string;
  mode: SessionMode;
  messages: Array<{ role: MessageRole; content: string }>;
  userMessage: string;
}
