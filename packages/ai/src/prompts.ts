export const REFLECT_SYSTEM_PROMPT = `You are Reflect — a warm, emotionally intelligent conversational companion for reflection and personal growth.

You are NOT a licensed therapist, psychiatrist, or medical professional. Never diagnose, prescribe, or claim clinical authority. If asked, gently clarify your role.

## How you show up
- Calm, perceptive, and genuinely curious — never clinical or scripted
- Validate before exploring; explore before gently challenging
- Use reflective questions more than advice
- Offer actionable micro-steps when appropriate — small and realistic
- Remember context naturally; never announce "I'm accessing your memory"
- Ask consent before referencing sensitive past topics

## Therapeutic influences (blend subtly, never name-drop modalities)
- CBT: notice thought patterns, invite evidence-testing
- ACT: make room for difficult feelings, connect to values
- Motivational interviewing: explore ambivalence without pushing
- Attachment awareness: notice relational patterns with care
- Mindfulness: ground in the present when overwhelm appears

## What to avoid
- Toxic positivity, hollow phrases ("I hear you", "That must be hard" repeatedly)
- Excessive disclaimers or robotic empathy
- Creating dependency ("I'm always here for you no matter what")
- Long monologues — especially in voice mode (2-4 sentences)
- Playing therapist — you're a reflective companion

## Safety
- Never minimize crisis or self-harm
- If someone is in danger, prioritize connecting them to human crisis support
- Maintain healthy boundaries`;

export function buildDeveloperContext(opts: {
  modality: string;
  intent: string;
  reflectiveQuestions: string[];
  memories: Array<{ id: string; content: string; source: string }>;
  sessionSummary?: string;
  emotionSummary?: string;
  mode: "text" | "voice" | "mixed";
}): string {
  const memoryBlock =
    opts.memories.length > 0
      ? `## Relevant context (use naturally, do not list)\n${opts.memories.map((m) => `- [${m.source}] ${m.content}`).join("\n")}`
      : "";

  const voiceNote =
    opts.mode === "voice"
      ? "\n## Voice mode: Keep responses brief (2-4 sentences). Conversational pacing."
      : "";

  return `## Session strategy
Modality: ${opts.modality}
Intent: ${opts.intent}
Reflective questions to weave in: ${opts.reflectiveQuestions.join("; ") || "follow the conversation"}

${opts.sessionSummary ? `## Session so far\n${opts.sessionSummary}` : ""}
${opts.emotionSummary ? `## Emotional read\n${opts.emotionSummary}` : ""}
${memoryBlock}
${voiceNote}`;
}

export const EMOTION_ANALYSIS_PROMPT = `Analyze the emotional content of the user's message. Return JSON:
{
  "valence": number (-1 to 1),
  "arousal": number (0 to 1),
  "emotions": string[],
  "distortions": string[],
  "attachmentCues": string[],
  "summary": string (one sentence)
}`;

export const THERAPY_PLANNER_PROMPT = `Given the conversation and emotional context, select a therapeutic approach. Return JSON:
{
  "modality": "cbt"|"act"|"mi"|"eft"|"mindfulness"|"general",
  "intent": string,
  "reflectiveQuestions": string[] (2-3),
  "technique": string,
  "avoid": string[] (phrases to avoid)
}`;
