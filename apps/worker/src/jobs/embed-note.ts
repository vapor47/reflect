import type { Database } from "@reflect/db";
import { quickNotes, noteEmbeddings } from "@reflect/db";
import { createEmbedding, embeddingToPgVector } from "@reflect/memory";
import { eq, sql } from "drizzle-orm";
import OpenAI from "openai";
import { readFile } from "fs/promises";

export async function embedNoteJob(
  db: Database,
  openai: OpenAI,
  data: { noteId: string; userId: string; transcribe?: boolean }
) {
  const [note] = await db
    .select()
    .from(quickNotes)
    .where(eq(quickNotes.id, data.noteId))
    .limit(1);

  if (!note) return;

  let text = note.content ?? note.transcript ?? "";

  if (data.transcribe && note.audioPath && !text) {
    try {
      const audioBuffer = await readFile(note.audioPath);
      const file = new File([audioBuffer], "note.webm", { type: "audio/webm" });
      const transcription = await openai.audio.transcriptions.create({
        file,
        model: "whisper-1",
      });
      text = transcription.text;
      await db
        .update(quickNotes)
        .set({ transcript: text, updatedAt: new Date() })
        .where(eq(quickNotes.id, data.noteId));
    } catch {
      return;
    }
  }

  if (!text) return;

  const embedding = await createEmbedding(openai, text);
  const vecStr = embeddingToPgVector(embedding);

  await db.execute(sql`
    INSERT INTO note_embeddings (note_id, user_id, embedding)
    VALUES (${data.noteId}::uuid, ${data.userId}::uuid, ${vecStr}::vector)
    ON CONFLICT DO NOTHING
  `);

  const themes = await classifyNoteThemes(openai, text);
  await db
    .update(quickNotes)
    .set({ emotionalThemes: themes, updatedAt: new Date() })
    .where(eq(quickNotes.id, data.noteId));
}

async function classifyNoteThemes(
  openai: OpenAI,
  text: string
): Promise<string[]> {
  try {
    const res = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            'Return JSON: { "themes": string[], "moodTags": string[] }',
        },
        { role: "user", content: text },
      ],
    });
    const parsed = JSON.parse(res.choices[0]?.message?.content ?? "{}") as {
      themes?: string[];
      moodTags?: string[];
    };
    return [...(parsed.themes ?? []), ...(parsed.moodTags ?? [])];
  } catch {
    return [];
  }
}
