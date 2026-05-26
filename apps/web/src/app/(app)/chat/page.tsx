"use client";

import { useCallback, useEffect, useState } from "react";
import { ChatThread, type ChatMessage } from "@/components/chat/ChatThread";
import { ChatInput } from "@/components/chat/ChatInput";
import { CrisisResourcesPanel } from "@/components/safety/CrisisResourcesPanel";
import { apiFetch, streamMessage } from "@/lib/api";

interface Session {
  id: string;
  mode: string;
}

export default function ChatPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [showCrisis, setShowCrisis] = useState(false);

  useEffect(() => {
    apiFetch<{ session: Session }>("/v1/sessions", {
      method: "POST",
      body: JSON.stringify({ mode: "text" }),
    }).then((res) => setSession(res.session));
  }, []);

  const handleSend = useCallback(
    async (content: string) => {
      if (!session) return;

      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content,
      };
      setMessages((prev) => [...prev, userMsg]);
      setStreaming(true);

      const assistantId = crypto.randomUUID();
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: "assistant", content: "", streaming: true },
      ]);

      try {
        await streamMessage(session.id, content, {
          onChunk: (text) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: m.content + text }
                  : m
              )
            );
          },
          onSafetyHold: () => setShowCrisis(true),
          onDone: (data) => {
            const final = data as { content?: string };
            if (final.content) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: final.content!, streaming: false }
                    : m
                )
              );
            } else {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, streaming: false } : m
                )
              );
            }
          },
          onError: (msg) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: `Something went wrong: ${msg}`, streaming: false }
                  : m
              )
            );
          },
        });
      } finally {
        setStreaming(false);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, streaming: false } : m
          )
        );
      }
    },
    [session]
  );

  return (
    <div className="h-screen flex flex-col">
      {showCrisis && (
        <CrisisResourcesPanel onDismiss={() => setShowCrisis(false)} />
      )}
      <ChatThread messages={messages} />
      <ChatInput onSend={handleSend} disabled={streaming || !session} />
    </div>
  );
}
