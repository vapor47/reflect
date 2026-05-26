import type { TherapyModality } from "@reflect/shared";
import OpenAI from "openai";
import { z } from "zod";
import type { EmotionAnalysis } from "./emotion.js";
import { THERAPY_PLANNER_PROMPT } from "./prompts.js";

const planSchema = z.object({
  modality: z.enum([
    "cbt",
    "act",
    "mi",
    "eft",
    "mindfulness",
    "general",
  ]),
  intent: z.string(),
  reflectiveQuestions: z.array(z.string()),
  technique: z.string(),
  avoid: z.array(z.string()),
});

export type TherapyPlan = z.infer<typeof planSchema>;

export async function planTherapyResponse(
  openai: OpenAI,
  userMessage: string,
  emotion: EmotionAnalysis,
  recentContext: string
): Promise<TherapyPlan> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.5,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: THERAPY_PLANNER_PROMPT },
        {
          role: "user",
          content: `Context:\n${recentContext}\n\nEmotion: ${emotion.summary}\nEmotions: ${emotion.emotions.join(", ")}\n\nMessage:\n${userMessage}`,
        },
      ],
    });

    return planSchema.parse(
      JSON.parse(response.choices[0]?.message?.content ?? "{}")
    );
  } catch {
    return {
      modality: "general" as TherapyModality,
      intent: "Explore and validate the user's experience",
      reflectiveQuestions: [
        "What's coming up for you as you share this?",
        "What would feel most helpful right now?",
      ],
      technique: "reflective listening",
      avoid: ["I hear you", "That must be so hard"],
    };
  }
}
