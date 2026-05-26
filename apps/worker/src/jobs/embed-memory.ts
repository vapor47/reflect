import type { Database } from "@reflect/db";
import { memoryItems, memoryEmbeddings } from "@reflect/db";
import { createEmbedding, embeddingToPgVector } from "@reflect/memory";
import { eq, sql } from "drizzle-orm";
import OpenAI from "openai";

export async function embedMemoryJob(
  db: Database,
  openai: OpenAI,
  data: { memoryId: string; userId: string }
) {
  const [memory] = await db
    .select()
    .from(memoryItems)
    .where(eq(memoryItems.id, data.memoryId))
    .limit(1);

  if (!memory) return;

  const embedding = await createEmbedding(openai, memory.content);
  const vecStr = embeddingToPgVector(embedding);

  await db.execute(sql`
    DELETE FROM memory_embeddings WHERE memory_id = ${data.memoryId}::uuid
  `);

  await db.execute(sql`
    INSERT INTO memory_embeddings (memory_id, user_id, embedding)
    VALUES (${data.memoryId}::uuid, ${data.userId}::uuid, ${vecStr}::vector)
  `);
}
