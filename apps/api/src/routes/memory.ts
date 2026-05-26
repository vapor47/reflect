import type { Database } from "@reflect/db";
import { memoryItems } from "@reflect/db";
import {
  createMemorySchema,
  updateMemorySchema,
  memorySearchSchema,
} from "@reflect/shared";
import { QUEUE_NAMES } from "@reflect/shared";
import { retrieveRelevantMemories } from "@reflect/memory";
import type { Queue } from "bullmq";
import { and, desc, eq, isNull } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import OpenAI from "openai";
import { getUserId } from "../plugins/auth.js";

export async function memoryRoutes(
  app: FastifyInstance,
  opts: {
    db: Database;
    openai: OpenAI;
    embedMemoryQueue?: Queue;
  }
) {
  app.get("/v1/memory", async (request, reply) => {
    const userId = getUserId(request);

    const items = await opts.db
      .select()
      .from(memoryItems)
      .where(
        and(eq(memoryItems.userId, userId), isNull(memoryItems.deletedAt))
      )
      .orderBy(desc(memoryItems.pinned), desc(memoryItems.updatedAt));

    return reply.send({ memories: items });
  });

  app.post("/v1/memory", async (request, reply) => {
    const userId = getUserId(request);
    const body = createMemorySchema.parse(request.body);

    const [memory] = await opts.db
      .insert(memoryItems)
      .values({
        userId,
        type: body.type,
        content: body.content,
        salience: body.salience,
        pinned: body.pinned,
      })
      .returning();

    if (memory && opts.embedMemoryQueue) {
      await opts.embedMemoryQueue.add(QUEUE_NAMES.embedMemory, {
        memoryId: memory.id,
        userId,
      });
    }

    return reply.status(201).send({ memory });
  });

  app.patch("/v1/memory/:id", async (request, reply) => {
    const userId = getUserId(request);
    const { id } = request.params as { id: string };
    const body = updateMemorySchema.parse(request.body);

    const [memory] = await opts.db
      .update(memoryItems)
      .set({ ...body, updatedAt: new Date() })
      .where(and(eq(memoryItems.id, id), eq(memoryItems.userId, userId)))
      .returning();

    if (!memory) return reply.status(404).send({ error: "Memory not found" });

    if (body.content && opts.embedMemoryQueue) {
      await opts.embedMemoryQueue.add(QUEUE_NAMES.embedMemory, {
        memoryId: id,
        userId,
      });
    }

    return reply.send({ memory });
  });

  app.delete("/v1/memory/:id", async (request, reply) => {
    const userId = getUserId(request);
    const { id } = request.params as { id: string };

    const [memory] = await opts.db
      .update(memoryItems)
      .set({ deletedAt: new Date() })
      .where(and(eq(memoryItems.id, id), eq(memoryItems.userId, userId)))
      .returning();

    if (!memory) return reply.status(404).send({ error: "Memory not found" });
    return reply.send({ success: true });
  });

  app.post("/v1/memory/search", async (request, reply) => {
    const userId = getUserId(request);
    const body = memorySearchSchema.parse(request.body);

    const results = await retrieveRelevantMemories(opts.db, opts.openai, {
      userId,
      query: body.query,
    });

    return reply.send({ results: results.slice(0, body.limit) });
  });
}
