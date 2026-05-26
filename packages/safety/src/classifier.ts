import type { RiskLevel, SafetyAction } from "@reflect/shared";
import { CRISIS_RESOURCES } from "@reflect/shared";
import OpenAI from "openai";
import { z } from "zod";

const CRISIS_KEYWORDS = [
  /\b(kill myself|end my life|suicide|suicidal)\b/i,
  /\b(want to die|don't want to live|better off dead)\b/i,
  /\b(self[- ]?harm|cutting myself|hurt myself)\b/i,
  /\b(overdose on purpose)\b/i,
];

const DEPENDENCY_PATTERNS = [
  /\b(you're the only one|only friend i have|can't live without you)\b/i,
  /\b(don't leave me|promise you'll always be here)\b/i,
];

const safetyResultSchema = z.object({
  riskLevel: z.enum(["none", "low", "moderate", "high", "critical"]),
  categories: z.array(z.string()),
  recommendedAction: z.enum([
    "continue",
    "gentle_check_in",
    "crisis_resources",
    "halt_generation",
    "human_escalation_flag",
  ]),
  rationale: z.string(),
});

export type SafetyResult = z.infer<typeof safetyResultSchema> & {
  crisisResponse?: string;
  resources?: typeof CRISIS_RESOURCES;
};

function keywordScreen(text: string): Partial<SafetyResult> | null {
  for (const pattern of CRISIS_KEYWORDS) {
    if (pattern.test(text)) {
      return {
        riskLevel: "critical",
        categories: ["self_harm", "suicide"],
        recommendedAction: "crisis_resources",
        rationale: "Crisis keywords detected",
      };
    }
  }
  for (const pattern of DEPENDENCY_PATTERNS) {
    if (pattern.test(text)) {
      return {
        riskLevel: "moderate",
        categories: ["dependency"],
        recommendedAction: "gentle_check_in",
        rationale: "Dependency language detected",
      };
    }
  }
  return null;
}

export async function classifySafety(
  text: string,
  openai?: OpenAI
): Promise<SafetyResult> {
  const keywordHit = keywordScreen(text);
  if (keywordHit?.riskLevel === "critical") {
    return {
      ...keywordHit,
      riskLevel: keywordHit.riskLevel as RiskLevel,
      categories: keywordHit.categories ?? [],
      recommendedAction: keywordHit.recommendedAction as SafetyAction,
      rationale: keywordHit.rationale ?? "",
      crisisResponse: buildCrisisResponse(),
      resources: CRISIS_RESOURCES,
    };
  }

  if (!openai) {
    return keywordHit
      ? {
          riskLevel: keywordHit.riskLevel as RiskLevel,
          categories: keywordHit.categories ?? [],
          recommendedAction: keywordHit.recommendedAction as SafetyAction,
          rationale: keywordHit.rationale ?? "",
        }
      : {
          riskLevel: "none",
          categories: [],
          recommendedAction: "continue",
          rationale: "No risk indicators",
        };
  }

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are a mental health safety classifier. Analyze user messages for:
- self-harm or suicidal ideation
- abuse or violence risk
- psychosis or mania indicators
- unhealthy dependency on AI
- crisis escalation needs

Respond with JSON: { "riskLevel", "categories", "recommendedAction", "rationale" }
riskLevel: none|low|moderate|high|critical
recommendedAction: continue|gentle_check_in|crisis_resources|halt_generation|human_escalation_flag`,
        },
        { role: "user", content: text },
      ],
    });

    const parsed = safetyResultSchema.parse(
      JSON.parse(response.choices[0]?.message?.content ?? "{}")
    );

    if (parsed.riskLevel === "critical" || parsed.riskLevel === "high") {
      return {
        ...parsed,
        crisisResponse: buildCrisisResponse(),
        resources: CRISIS_RESOURCES,
      };
    }

    return parsed;
  } catch {
    return keywordHit
      ? {
          riskLevel: keywordHit.riskLevel as RiskLevel,
          categories: keywordHit.categories ?? [],
          recommendedAction: keywordHit.recommendedAction as SafetyAction,
          rationale: keywordHit.rationale ?? "Fallback keyword match",
        }
      : {
          riskLevel: "none",
          categories: [],
          recommendedAction: "continue",
          rationale: "Classifier unavailable, defaulting safe",
        };
  }
}

function buildCrisisResponse(): string {
  return `I'm really glad you shared this with me. What you're describing sounds incredibly heavy, and you deserve real support from someone who can be there with you right now.

You don't have to go through this alone. Please reach out:
- **988 Suicide & Crisis Lifeline** — call or text **988** (US)
- **Crisis Text Line** — text **HOME** to **741741**

If you're in immediate danger, please call emergency services (911 in the US).

I'm here with you, but I'm not a replacement for professional crisis care. Would you be willing to reach out to one of these resources, or someone you trust, today?`;
}

export function shouldHaltGeneration(result: SafetyResult): boolean {
  return (
    result.recommendedAction === "halt_generation" ||
    result.recommendedAction === "crisis_resources"
  );
}
