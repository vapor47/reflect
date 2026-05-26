import { z } from "zod";

export const domainEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("message.created"),
    payload: z.object({
      userId: z.string().uuid(),
      sessionId: z.string().uuid(),
      messageId: z.string().uuid(),
    }),
  }),
  z.object({
    type: z.literal("session.ended"),
    payload: z.object({
      userId: z.string().uuid(),
      sessionId: z.string().uuid(),
    }),
  }),
  z.object({
    type: z.literal("note.created"),
    payload: z.object({
      userId: z.string().uuid(),
      noteId: z.string().uuid(),
    }),
  }),
  z.object({
    type: z.literal("safety.triggered"),
    payload: z.object({
      userId: z.string().uuid(),
      sessionId: z.string().uuid().optional(),
      riskLevel: z.string(),
    }),
  }),
  z.object({
    type: z.literal("memory.proposed"),
    payload: z.object({
      userId: z.string().uuid(),
      content: z.string(),
      type: z.string(),
    }),
  }),
]);

export type DomainEvent = z.infer<typeof domainEventSchema>;

export const QUEUE_NAMES = {
  embedNote: "embed-note",
  embedMemory: "embed-memory",
  clusterNotes: "cluster-notes",
  sessionSummary: "session-summary",
  computeInsights: "compute-insights",
  consolidateMemories: "consolidate-memories",
} as const;
