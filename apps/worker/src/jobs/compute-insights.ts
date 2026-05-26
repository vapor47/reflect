import type { Database } from "@reflect/db";
import { insights, quickNotes, moodEntries, memoryItems } from "@reflect/db";
import { eq, desc, isNull, and } from "drizzle-orm";
import OpenAI from "openai";

export async function computeInsightsJob(
  db: Database,
  openai: OpenAI,
  data: { userId: string }
) {
  const [recentMoods, recentNotes, recentMemories] = await Promise.all([
    db
      .select()
      .from(moodEntries)
      .where(eq(moodEntries.userId, data.userId))
      .orderBy(desc(moodEntries.createdAt))
      .limit(30),
    db
      .select()
      .from(quickNotes)
      .where(
        and(eq(quickNotes.userId, data.userId), isNull(quickNotes.deletedAt))
      )
      .orderBy(desc(quickNotes.createdAt))
      .limit(20),
    db
      .select()
      .from(memoryItems)
      .where(
        and(eq(memoryItems.userId, data.userId), isNull(memoryItems.deletedAt))
      )
      .limit(20),
  ]);

  const context = JSON.stringify({
    moods: recentMoods.map((m) => ({ score: m.score, label: m.label })),
    notes: recentNotes.map((n) => n.content ?? n.transcript),
    memories: recentMemories.map((m) => m.content),
  });

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.4,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `Identify 1-3 meaningful patterns in this user's emotional data.
Return JSON: { "insights": [{ "title": string, "description": string, "modality": string, "confidence": number }] }`,
      },
      { role: "user", content: context },
    ],
  });

  const parsed = JSON.parse(
    response.choices[0]?.message?.content ?? "{}"
  ) as {
    insights?: Array<{
      title: string;
      description: string;
      modality?: string;
      confidence?: number;
    }>;
  };

  for (const insight of parsed.insights ?? []) {
    await db.insert(insights).values({
      userId: data.userId,
      title: insight.title,
      description: insight.description,
      modality: insight.modality as "cbt" | "act" | "mi" | "eft" | "mindfulness" | "general" | undefined,
      confidence: insight.confidence ?? 0.5,
    });
  }
}
