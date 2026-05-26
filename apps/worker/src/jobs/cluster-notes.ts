import type { Database } from "@reflect/db";
import { quickNotes, noteClusters } from "@reflect/db";
import { and, eq, isNull } from "drizzle-orm";
import OpenAI from "openai";

export async function clusterNotesJob(
  db: Database,
  openai: OpenAI,
  data: { userId: string }
) {
  const notes = await db
    .select()
    .from(quickNotes)
    .where(
      and(eq(quickNotes.userId, data.userId), isNull(quickNotes.deletedAt))
    )
    .limit(100);

  if (notes.length < 3) return;

  const noteTexts = notes
    .map((n) => `- ${n.id}: ${n.content ?? n.transcript ?? ""}`)
    .join("\n");

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.3,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `Group these notes into 2-5 thematic clusters. Return JSON:
{ "clusters": [{ "label": string, "description": string, "noteIds": string[] }] }`,
      },
      { role: "user", content: noteTexts },
    ],
  });

  const parsed = JSON.parse(
    response.choices[0]?.message?.content ?? "{}"
  ) as {
    clusters?: Array<{
      label: string;
      description: string;
      noteIds: string[];
    }>;
  };

  for (const cluster of parsed.clusters ?? []) {
    const [created] = await db
      .insert(noteClusters)
      .values({
        userId: data.userId,
        label: cluster.label,
        description: cluster.description,
        noteCount: cluster.noteIds.length,
      })
      .returning();

    if (created) {
      for (const noteId of cluster.noteIds) {
        await db
          .update(quickNotes)
          .set({ clusterId: created.id })
          .where(eq(quickNotes.id, noteId));
      }
    }
  }
}
