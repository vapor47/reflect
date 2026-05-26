import OpenAI from "openai";
import { z } from "zod";
import { EMOTION_ANALYSIS_PROMPT } from "./prompts.js";

const emotionSchema = z.object({
  valence: z.number().min(-1).max(1),
  arousal: z.number().min(0).max(1),
  emotions: z.array(z.string()),
  distortions: z.array(z.string()),
  attachmentCues: z.array(z.string()),
  summary: z.string(),
});

export type EmotionAnalysis = z.infer<typeof emotionSchema>;

export async function analyzeEmotion(
  openai: OpenAI,
  userMessage: string,
  recentContext: string
): Promise<EmotionAnalysis> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: EMOTION_ANALYSIS_PROMPT },
        {
          role: "user",
          content: `Recent context:\n${recentContext}\n\nCurrent message:\n${userMessage}`,
        },
      ],
    });

    return emotionSchema.parse(
      JSON.parse(response.choices[0]?.message?.content ?? "{}")
    );
  } catch {
    return {
      valence: 0,
      arousal: 0.5,
      emotions: [],
      distortions: [],
      attachmentCues: [],
      summary: "Unable to analyze emotion",
    };
  }
}
