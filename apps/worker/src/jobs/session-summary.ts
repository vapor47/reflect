import type { Database } from "@reflect/db";
import {
  messages,
  sessionSummaries,
  therapySessions,
} from "@reflect/db";
import { eq } from "drizzle-orm";
import OpenAI from "openai";

export async function sessionSummaryJob(
  db: Database,
  openai: OpenAI,
  data: { sessionId: string; userId: string }
) {
  const sessionMessages = await db
    .select()
    .from(messages)
    .where(eq(messages.sessionId, data.sessionId))
    .orderBy(messages.createdAt);

  if (sessionMessages.length < 2) return;

  const transcript = sessionMessages
    .map((m) => `${m.role}: ${m.content}`)
    .join("\n");

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.3,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `Summarize this therapy reflection session. Return JSON:
{ "summary": string, "keyThemes": string[], "followUps": string[] }`,
      },
      { role: "user", content: transcript.slice(0, 12000) },
    ],
  });

  const parsed = JSON.parse(
    response.choices[0]?.message?.content ?? "{}"
  ) as {
    summary?: string;
    keyThemes?: string[];
    followUps?: string[];
  };

  if (!parsed.summary) return;

  await db.insert(sessionSummaries).values({
    sessionId: data.sessionId,
    userId: data.userId,
    summary: parsed.summary,
    keyThemes: parsed.keyThemes ?? [],
    followUps: parsed.followUps ?? [],
  });

  await db
    .update(therapySessions)
    .set({
      contextJson: {
        summary: parsed.summary,
        activeThemes: parsed.keyThemes,
      },
      updatedAt: new Date(),
    })
    .where(eq(therapySessions.id, data.sessionId));
}
