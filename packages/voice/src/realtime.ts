import { buildVoiceInstructions } from "@reflect/ai";

export interface RealtimeSessionConfig {
  model: string;
  voice: string;
  instructions: string;
  turnDetection: {
    type: "server_vad";
    threshold: number;
    prefix_padding_ms: number;
    silence_duration_ms: number;
  };
  input_audio_transcription?: { model: string };
}

export function buildRealtimeConfig(opts: {
  voice?: string;
  sessionSummary?: string;
  memories?: Array<{ content: string }>;
}): RealtimeSessionConfig {
  return {
    model: "gpt-4o-realtime-preview",
    voice: opts.voice ?? "marin",
    instructions: buildVoiceInstructions(opts.sessionSummary, opts.memories),
    turnDetection: {
      type: "server_vad",
      threshold: 0.5,
      prefix_padding_ms: 300,
      silence_duration_ms: 500,
    },
    input_audio_transcription: { model: "whisper-1" },
  };
}

export async function createEphemeralToken(
  apiKey: string,
  sessionConfig: RealtimeSessionConfig
): Promise<{ client_secret: { value: string; expires_at: number } }> {
  const response = await fetch(
    "https://api.openai.com/v1/realtime/sessions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(sessionConfig),
    }
  );

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Failed to create realtime session: ${err}`);
  }

  return response.json() as Promise<{
    client_secret: { value: string; expires_at: number };
  }>;
}
