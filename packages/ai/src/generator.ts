import type { SessionMode } from "@reflect/shared";
import OpenAI from "openai";
import {
  REFLECT_SYSTEM_PROMPT,
  buildDeveloperContext,
} from "./prompts.js";
import type { TherapyPlan } from "./planner.js";
import type { RetrievedMemory } from "@reflect/memory";

export interface GenerateOptions {
  openai: OpenAI;
  messages: Array<{ role: "user" | "assistant" | "system"; content: string }>;
  userMessage: string;
  plan: TherapyPlan;
  memories: RetrievedMemory[];
  sessionSummary?: string;
  emotionSummary?: string;
  mode: SessionMode;
  onChunk?: (chunk: string) => void;
}

export async function generateResponse(
  opts: GenerateOptions
): Promise<string> {
  const developerContext = buildDeveloperContext({
    modality: opts.plan.modality,
    intent: opts.plan.intent,
    reflectiveQuestions: opts.plan.reflectiveQuestions,
    memories: opts.memories.map((m) => ({
      id: m.id,
      content: m.content,
      source: m.source,
    })),
    sessionSummary: opts.sessionSummary,
    emotionSummary: opts.emotionSummary,
    mode: opts.mode,
  });

  const chatMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    {
      role: "system",
      content: `${REFLECT_SYSTEM_PROMPT}\n\n---\n\n${developerContext}`,
    },
    ...opts.messages.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
    { role: "user", content: opts.userMessage },
  ];

  if (opts.onChunk) {
    const stream = await opts.openai.chat.completions.create({
      model: "gpt-4o",
      temperature: 0.7,
      max_tokens: opts.mode === "voice" ? 300 : 800,
      stream: true,
      messages: chatMessages,
    });

    let full = "";
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content ?? "";
      if (delta) {
        full += delta;
        opts.onChunk(delta);
      }
    }
    return full;
  }

  const response = await opts.openai.chat.completions.create({
    model: "gpt-4o",
    temperature: 0.7,
    max_tokens: opts.mode === "voice" ? 300 : 800,
    messages: chatMessages,
  });

  return response.choices[0]?.message?.content ?? "";
}

export function adjustToneForVoice(text: string): string {
  return text
    .replace(/\n\n+/g, " ")
    .replace(/\*\*/g, "")
    .trim();
}
