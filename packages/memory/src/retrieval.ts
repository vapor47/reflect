import type { Database } from "@reflect/db";
import {
  memoryEmbeddings,
  memoryItems,
  quickNotes,
  noteEmbeddings,
} from "@reflect/db";
import {
  MEMORY_RETRIEVAL_FINAL,
  MEMORY_RETRIEVAL_TOP_K,
} from "@reflect/shared";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import OpenAI from "openai";
import { createEmbedding, cosineSimilarity } from "./embeddings.js";

export interface RetrievedMemory {
  id: string;
  content: string;
  type: string;
  salience: number;
  pinned: boolean;
  score: number;
  source: "memory" | "note";
}

export interface RetrievalContext {
  userId: string;
  query: string;
  emotionSummary?: string;
}

function buildQueryText(ctx: RetrievalContext): string {
  const parts = [ctx.query];
  if (ctx.emotionSummary) parts.push(ctx.emotionSummary);
  return parts.join("\n");
}

function mmrSelect(
  candidates: RetrievedMemory[],
  limit: number,
  lambda = 0.7
): RetrievedMemory[] {
  const selected: RetrievedMemory[] = [];
  const remaining = [...candidates];

  while (selected.length < limit && remaining.length > 0) {
    let bestIdx = 0;
    let bestScore = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i]!;
      const relevance = candidate.score;
      let maxSim = 0;
      for (const s of selected) {
        const sim =
          candidate.content.toLowerCase().includes(s.content.toLowerCase().slice(0, 20))
            ? 0.5
            : 0;
        maxSim = Math.max(maxSim, sim);
      }
      const mmrScore = lambda * relevance - (1 - lambda) * maxSim;
      if (mmrScore > bestScore) {
        bestScore = mmrScore;
        bestIdx = i;
      }
    }

    selected.push(remaining.splice(bestIdx, 1)[0]!);
  }

  return selected;
}

export async function retrieveRelevantMemories(
  db: Database,
  openai: OpenAI,
  ctx: RetrievalContext
): Promise<RetrievedMemory[]> {
  const queryText = buildQueryText(ctx);
  const queryEmbedding = await createEmbedding(openai, queryText);

  const memories = await db
    .select({
      id: memoryItems.id,
      content: memoryItems.content,
      type: memoryItems.type,
      salience: memoryItems.salience,
      pinned: memoryItems.pinned,
      embedding: memoryEmbeddings.embedding,
    })
    .from(memoryItems)
    .leftJoin(memoryEmbeddings, eq(memoryItems.id, memoryEmbeddings.memoryId))
    .where(
      and(eq(memoryItems.userId, ctx.userId), isNull(memoryItems.deletedAt))
    )
    .orderBy(desc(memoryItems.pinned), desc(memoryItems.updatedAt))
    .limit(MEMORY_RETRIEVAL_TOP_K * 2);

  const candidates: RetrievedMemory[] = [];

  for (const m of memories) {
    let score = (m.salience ?? 0.5) * 0.3;
    if (m.pinned) score += 0.5;

    if (m.embedding) {
      try {
        const stored = JSON.parse(m.embedding) as number[];
        score += cosineSimilarity(queryEmbedding, stored) * 0.7;
      } catch {
        const vecMatch = m.embedding.match(/\[([\d.,\-e]+)\]/);
        if (vecMatch) {
          const stored = vecMatch[1]!.split(",").map(Number);
          score += cosineSimilarity(queryEmbedding, stored) * 0.7;
        }
      }
    }

    candidates.push({
      id: m.id,
      content: m.content,
      type: m.type,
      salience: m.salience ?? 0.5,
      pinned: m.pinned ?? false,
      score,
      source: "memory",
    });
  }

  const notes = await db
    .select({
      id: quickNotes.id,
      content: quickNotes.content,
      transcript: quickNotes.transcript,
      embedding: noteEmbeddings.embedding,
      createdAt: quickNotes.createdAt,
    })
    .from(quickNotes)
    .leftJoin(noteEmbeddings, eq(quickNotes.id, noteEmbeddings.noteId))
    .where(and(eq(quickNotes.userId, ctx.userId), isNull(quickNotes.deletedAt)))
    .orderBy(desc(quickNotes.createdAt))
    .limit(10);

  for (const n of notes) {
    const text = n.content ?? n.transcript ?? "";
    if (!text) continue;

    let score = 0.2;
    if (n.embedding) {
      try {
        const stored = JSON.parse(n.embedding) as number[];
        score += cosineSimilarity(queryEmbedding, stored) * 0.6;
      } catch {
        /* skip */
      }
    }

    candidates.push({
      id: n.id,
      content: text,
      type: "note",
      salience: 0.4,
      pinned: false,
      score,
      source: "note",
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  return mmrSelect(candidates.slice(0, MEMORY_RETRIEVAL_TOP_K), MEMORY_RETRIEVAL_FINAL);
}

export async function vectorSearchMemories(
  db: Database,
  userId: string,
  queryEmbedding: number[],
  limit: number
): Promise<RetrievedMemory[]> {
  const vecStr = `[${queryEmbedding.join(",")}]`;

  const rows = await db.execute(sql`
    SELECT mi.id, mi.content, mi.type, mi.salience, mi.pinned,
           1 - (me.embedding <=> ${vecStr}::vector) AS score
    FROM memory_items mi
    JOIN memory_embeddings me ON me.memory_id = mi.id
    WHERE mi.user_id = ${userId}::uuid AND mi.deleted_at IS NULL
    ORDER BY me.embedding <=> ${vecStr}::vector
    LIMIT ${limit}
  `);

  return (rows as unknown as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id),
    content: String(r.content),
    type: String(r.type),
    salience: Number(r.salience),
    pinned: Boolean(r.pinned),
    score: Number(r.score),
    source: "memory" as const,
  }));
}
