"use client";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
}

export function ChatThread({ messages }: { messages: ChatMessage[] }) {
  return (
    <div className="flex-1 overflow-y-auto px-6 py-8 space-y-6">
      {messages.length === 0 && (
        <div className="text-center py-20">
          <h2 className="font-serif text-2xl text-sage-800 mb-2">
            What&apos;s on your mind?
          </h2>
          <p className="text-stone-500 max-w-md mx-auto">
            This is a space to reflect, explore, and grow. There&apos;s no
            wrong way to start.
          </p>
        </div>
      )}
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
        >
          <div
            className={`max-w-[75%] rounded-2xl px-4 py-3 ${
              msg.role === "user"
                ? "bg-sage-600 text-white"
                : "bg-white border border-stone-200 text-stone-800"
            }`}
          >
            <p className="text-sm leading-relaxed whitespace-pre-wrap">
              {msg.content}
              {msg.streaming && (
                <span className="inline-block w-1.5 h-4 bg-sage-400 ml-0.5 animate-pulse" />
              )}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
