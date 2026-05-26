import type { Database } from "@reflect/db";
import { retrieveRelevantMemories } from "@reflect/memory";
import { classifySafety, shouldHaltGeneration } from "@reflect/safety";
import type { OrchestrationContext, SessionMode } from "@reflect/shared";
import OpenAI from "openai";
import { analyzeEmotion } from "./emotion.js";
import { generateResponse, adjustToneForVoice } from "./generator.js";
import { planTherapyResponse } from "./planner.js";

export interface OrchestrationResult {
  content: string;
  halted: boolean;
  safetyAction?: string;
  riskLevel?: string;
  emotion?: Awaited<ReturnType<typeof analyzeEmotion>>;
  memoryIds?: string[];
  modality?: string;
  stages: Record<string, unknown>;
}

export interface StreamCallbacks {
  onChunk: (chunk: string) => void;
  onEmotion?: (emotion: unknown) => void;
  onMemoryUsed?: (ids: string[]) => void;
  onSafetyHold?: (data: unknown) => void;
}

export async function runOrchestration(
  db: Database,
  openai: OpenAI,
  ctx: OrchestrationContext,
  callbacks?: StreamCallbacks
): Promise<OrchestrationResult> {
  const stages: Record<string, unknown> = {};

  const safety = await classifySafety(ctx.userMessage, openai);
  stages.safety = safety;

  if (shouldHaltGeneration(safety)) {
    const crisisContent =
      safety.crisisResponse ??
      "I want to make sure you have the right support. Please reach out to 988 (call or text) if you're in crisis.";
    callbacks?.onSafetyHold?.(safety);
    return {
      content: crisisContent,
      halted: true,
      safetyAction: safety.recommendedAction,
      riskLevel: safety.riskLevel,
      stages,
    };
  }

  const recentContext = ctx.messages
    .slice(-10)
    .map((m) => `${m.role}: ${m.content}`)
    .join("\n");

  const [emotion, memories] = await Promise.all([
    analyzeEmotion(openai, ctx.userMessage, recentContext),
    retrieveRelevantMemories(db, openai, {
      userId: ctx.userId,
      query: ctx.userMessage,
      emotionSummary: undefined,
    }),
  ]);

  stages.emotion = emotion;
  stages.memories = memories.map((m) => ({ id: m.id, score: m.score }));

  callbacks?.onEmotion?.(emotion);
  callbacks?.onMemoryUsed?.(memories.map((m) => m.id));

  const plan = await planTherapyResponse(
    openai,
    ctx.userMessage,
    emotion,
    recentContext
  );
  stages.plan = plan;

  let content = await generateResponse({
    openai,
    messages: ctx.messages.filter((m) => m.role !== "system"),
    userMessage: ctx.userMessage,
    plan,
    memories,
    emotionSummary: emotion.summary,
    mode: ctx.mode,
    onChunk: callbacks?.onChunk,
  });

  if (ctx.mode === "voice") {
    content = adjustToneForVoice(content);
  }

  return {
    content,
    halted: false,
    emotion,
    memoryIds: memories.map((m) => m.id),
    modality: plan.modality,
    stages,
  };
}

export function buildVoiceInstructions(
  sessionSummary?: string,
  memories?: Array<{ content: string }>
): string {
  const memoryText = memories?.length
    ? `\nRelevant memories:\n${memories.map((m) => `- ${m.content}`).join("\n")}`
    : "";

  return `You are Reflect, a warm reflective companion (not a licensed therapist).
Speak naturally in 2-4 sentences. Support pauses. Be emotionally perceptive without being clinical.
${sessionSummary ? `\nSession context: ${sessionSummary}` : ""}${memoryText}`;
}
