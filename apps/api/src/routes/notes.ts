import type { Database } from "@reflect/db";
import { quickNotes, noteClusters } from "@reflect/db";
import { createNoteSchema, updateNoteSchema } from "@reflect/shared";
import { QUEUE_NAMES } from "@reflect/shared";
import type { Queue } from "bullmq";
import { and, desc, eq, isNull } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { getUserId } from "../plugins/auth.js";

export async function noteRoutes(
  app: FastifyInstance,
  opts: { db: Database; embedNoteQueue?: Queue }
) {
  app.get("/v1/notes", async (request, reply) => {
    const userId = getUserId(request);

    const notes = await opts.db
      .select()
      .from(quickNotes)
      .where(
        and(eq(quickNotes.userId, userId), isNull(quickNotes.deletedAt))
      )
      .orderBy(desc(quickNotes.createdAt))
      .limit(100);

    return reply.send({ notes });
  });

  app.post("/v1/notes", async (request, reply) => {
    const userId = getUserId(request);
    const body = createNoteSchema.parse(request.body);

    const [note] = await opts.db
      .insert(quickNotes)
      .values({
        userId,
        source: body.source,
        content: body.content,
        moodTags: body.moodTags ?? [],
      })
      .returning();

    if (note && opts.embedNoteQueue) {
      await opts.embedNoteQueue.add(QUEUE_NAMES.embedNote, {
        noteId: note.id,
        userId,
      });
    }

    return reply.status(201).send({ note });
  });

  app.patch("/v1/notes/:id", async (request, reply) => {
    const userId = getUserId(request);
    const { id } = request.params as { id: string };
    const body = updateNoteSchema.parse(request.body);

    const [note] = await opts.db
      .update(quickNotes)
      .set({
        ...body,
        updatedAt: new Date(),
      })
      .where(and(eq(quickNotes.id, id), eq(quickNotes.userId, userId)))
      .returning();

    if (!note) return reply.status(404).send({ error: "Note not found" });
    return reply.send({ note });
  });

  app.delete("/v1/notes/:id", async (request, reply) => {
    const userId = getUserId(request);
    const { id } = request.params as { id: string };

    const [note] = await opts.db
      .update(quickNotes)
      .set({ deletedAt: new Date() })
      .where(and(eq(quickNotes.id, id), eq(quickNotes.userId, userId)))
      .returning();

    if (!note) return reply.status(404).send({ error: "Note not found" });
    return reply.send({ success: true });
  });

  app.get("/v1/notes/clusters", async (request, reply) => {
    const userId = getUserId(request);

    const clusters = await opts.db
      .select()
      .from(noteClusters)
      .where(eq(noteClusters.userId, userId))
      .orderBy(desc(noteClusters.updatedAt));

    return reply.send({ clusters });
  });

  app.post("/v1/notes/:id/transcribe", async (request, reply) => {
    const userId = getUserId(request);
    const { id } = request.params as { id: string };

    const [note] = await opts.db
      .select()
      .from(quickNotes)
      .where(and(eq(quickNotes.id, id), eq(quickNotes.userId, userId)))
      .limit(1);

    if (!note) return reply.status(404).send({ error: "Note not found" });

    if (opts.embedNoteQueue) {
      await opts.embedNoteQueue.add(QUEUE_NAMES.embedNote, {
        noteId: id,
        userId,
        transcribe: true,
      });
    }

    return reply.send({ status: "queued" });
  });
}
