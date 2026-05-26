import { createClient } from "./supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

async function getAuthHeaders(): Promise<HeadersInit> {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  return headers;
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { ...headers, ...options?.headers },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error?: string }).error ?? "API error");
  }

  return res.json() as Promise<T>;
}

export async function streamMessage(
  sessionId: string,
  content: string,
  callbacks: {
    onChunk: (text: string) => void;
    onEmotion?: (data: unknown) => void;
    onMemoryUsed?: (ids: string[]) => void;
    onSafetyHold?: (data: unknown) => void;
    onDone?: (data: unknown) => void;
    onError?: (message: string) => void;
  }
): Promise<void> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_URL}/v1/sessions/${sessionId}/messages`, {
    method: "POST",
    headers,
    body: JSON.stringify({ content }),
  });

  if (!res.ok || !res.body) {
    throw new Error("Stream failed");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    let eventType = "";
    for (const line of lines) {
      if (line.startsWith("event: ")) {
        eventType = line.slice(7);
      } else if (line.startsWith("data: ")) {
        const data = JSON.parse(line.slice(6)) as Record<string, unknown>;
        switch (eventType) {
          case "chunk":
            callbacks.onChunk((data.text as string) ?? "");
            break;
          case "emotion":
            callbacks.onEmotion?.(data);
            break;
          case "memory_used":
            callbacks.onMemoryUsed?.((data.ids as string[]) ?? []);
            break;
          case "safety_hold":
            callbacks.onSafetyHold?.(data);
            break;
          case "done":
            callbacks.onDone?.(data);
            break;
          case "error":
            callbacks.onError?.((data.message as string) ?? "Error");
            break;
        }
      }
    }
  }
}
