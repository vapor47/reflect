import { runOrchestration } from "@reflect/ai";
import type { Database } from "@reflect/db";
import {
  messages,
  therapySessions,
  emotionalSnapshots,
  safetyEvents,
  orchestrationTraces,
  moodEntries,
} from "@reflect/db";
import { createSessionSchema, sendMessageSchema } from "@reflect/shared";
import { QUEUE_NAMES } from "@reflect/shared";
import type { Queue } from "bullmq";
import { and, desc, eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import OpenAI from "openai";
import { getUserId } from "../plugins/auth.js";
import { initSse, sendSseEvent, endSse } from "../lib/sse.js";
import { createHash } from "crypto";

export async function sessionRoutes(
  app: FastifyInstance,
  opts: {
    db: Database;
    openai: OpenAI;
    sessionSummaryQueue?: Queue;
  }
) {
  app.post("/v1/sessions", async (request, reply) => {
    const userId = getUserId(request);
    const body = createSessionSchema.parse(request.body ?? {});

    if (body.resumeSessionId) {
      const existing = await opts.db
        .select()
        .from(therapySessions)
        .where(
          and(
            eq(therapySessions.id, body.resumeSessionId),
            eq(therapySessions.userId, userId)
          )
        )
        .limit(1);

      if (existing[0] && !existing[0].endedAt) {
        return reply.send({ session: existing[0] });
      }
    }

    const [session] = await opts.db
      .insert(therapySessions)
      .values({
        userId,
        mode: body.mode,
      })
      .returning();

    return reply.status(201).send({ session });
  });

  app.get("/v1/sessions/:id", async (request, reply) => {
    const userId = getUserId(request);
    const { id } = request.params as { id: string };

    const [session] = await opts.db
      .select()
      .from(therapySessions)
      .where(
        and(eq(therapySessions.id, id), eq(therapySessions.userId, userId))
      )
      .limit(1);

    if (!session) return reply.status(404).send({ error: "Session not found" });

    const sessionMessages = await opts.db
      .select()
      .from(messages)
      .where(eq(messages.sessionId, id))
      .orderBy(messages.createdAt)
      .limit(100);

    return reply.send({ session, messages: sessionMessages });
  });

  app.post("/v1/sessions/:id/messages", async (request, reply) => {
    const userId = getUserId(request);
    const { id: sessionId } = request.params as { id: string };
    const body = sendMessageSchema.parse(request.body);

    const [session] = await opts.db
      .select()
      .from(therapySessions)
      .where(
        and(
          eq(therapySessions.id, sessionId),
          eq(therapySessions.userId, userId)
        )
      )
      .limit(1);

    if (!session) return reply.status(404).send({ error: "Session not found" });

    await opts.db.insert(messages).values({
      sessionId,
      userId,
      role: "user",
      content: body.content,
    });

    const history = await opts.db
      .select()
      .from(messages)
      .where(eq(messages.sessionId, sessionId))
      .orderBy(messages.createdAt)
      .limit(50);

    initSse(reply);

    let assistantContent = "";

    try {
      const result = await runOrchestration(
        opts.db,
        opts.openai,
        {
          userId,
          sessionId,
          mode: session.mode,
          messages: history.map((m) => ({
            role: m.role as "user" | "assistant" | "system",
            content: m.content,
          })),
          userMessage: body.content,
        },
        {
          onChunk: (chunk) => {
            assistantContent += chunk;
            sendSseEvent(reply, "chunk", { text: chunk });
          },
          onEmotion: (emotion) => {
            sendSseEvent(reply, "emotion", emotion);
          },
          onMemoryUsed: (ids) => {
            sendSseEvent(reply, "memory_used", { ids });
          },
          onSafetyHold: (data) => {
            sendSseEvent(reply, "safety_hold", data);
          },
        }
      );

      if (result.halted) {
        assistantContent = result.content;
        if (!assistantContent) {
          sendSseEvent(reply, "chunk", { text: result.content });
        }
      }

      const [assistantMsg] = await opts.db
        .insert(messages)
        .values({
          sessionId,
          userId,
          role: "assistant",
          content: result.content,
          metadata: {
            memoryIds: result.memoryIds,
            modality: result.modality,
            riskLevel: result.riskLevel,
          },
        })
        .returning();

      if (result.emotion) {
        await opts.db.insert(emotionalSnapshots).values({
          userId,
          sessionId,
          messageId: assistantMsg?.id,
          valence: result.emotion.valence,
          arousal: result.emotion.arousal,
          emotions: result.emotion.emotions,
          distortions: result.emotion.distortions,
          attachmentCues: result.emotion.attachmentCues,
        });

        await opts.db.insert(moodEntries).values({
          userId,
          sessionId,
          score: (result.emotion.valence + 1) / 2,
          label: result.emotion.emotions[0],
          source: "inferred",
        });
      }

      if (result.riskLevel && result.riskLevel !== "none") {
        await opts.db.insert(safetyEvents).values({
          userId,
          sessionId,
          riskLevel: result.riskLevel as "none" | "low" | "moderate" | "high" | "critical",
          categories: [],
          action: result.safetyAction ?? "continue",
          userContentHash: createHash("sha256")
            .update(body.content)
            .digest("hex")
            .slice(0, 16),
        });
      }

      await opts.db.insert(orchestrationTraces).values({
        userId,
        sessionId,
        messageId: assistantMsg?.id,
        stages: result.stages,
      });

      sendSseEvent(reply, "done", {
        messageId: assistantMsg?.id,
        content: result.content,
        halted: result.halted,
      });
    } catch (err) {
      sendSseEvent(reply, "error", {
        message: err instanceof Error ? err.message : "Unknown error",
      });
    }

    endSse(reply);
    return reply;
  });

  app.post("/v1/sessions/:id/end", async (request, reply) => {
    const userId = getUserId(request);
    const { id: sessionId } = request.params as { id: string };

    const [session] = await opts.db
      .update(therapySessions)
      .set({ endedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(therapySessions.id, sessionId),
          eq(therapySessions.userId, userId)
        )
      )
      .returning();

    if (!session) return reply.status(404).send({ error: "Session not found" });

    if (opts.sessionSummaryQueue) {
      await opts.sessionSummaryQueue.add(QUEUE_NAMES.sessionSummary, {
        userId,
        sessionId,
      });
    }

    return reply.send({ session });
  });

  app.get("/v1/sessions", async (request, reply) => {
    const userId = getUserId(request);

    const sessions = await opts.db
      .select()
      .from(therapySessions)
      .where(eq(therapySessions.userId, userId))
      .orderBy(desc(therapySessions.startedAt))
      .limit(50);

    return reply.send({ sessions });
  });
}
