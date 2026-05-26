"use client";

type VoiceState = "idle" | "listening" | "speaking" | "connecting";

interface VoiceOrbProps {
  state: VoiceState;
  onToggle: () => void;
}

const stateLabels: Record<VoiceState, string> = {
  idle: "Tap to begin",
  connecting: "Connecting...",
  listening: "Listening",
  speaking: "Reflect is speaking",
};

export function VoiceOrb({ state, onToggle }: VoiceOrbProps) {
  const isActive = state === "listening" || state === "speaking";

  return (
    <div className="flex flex-col items-center gap-6">
      <button
        onClick={onToggle}
        className={`relative w-40 h-40 rounded-full transition-all duration-500 ${
          isActive
            ? "bg-sage-400 shadow-lg shadow-sage-300/50"
            : "bg-sage-200 hover:bg-sage-300"
        }`}
      >
        {isActive && (
          <>
            <span className="absolute inset-0 rounded-full bg-sage-400/40 animate-ping" />
            <span className="absolute inset-2 rounded-full bg-sage-300/30 animate-pulse" />
          </>
        )}
        <span className="relative z-10 flex items-center justify-center w-full h-full">
          {state === "listening" && (
            <span className="text-4xl">🎙</span>
          )}
          {state === "speaking" && (
            <span className="text-4xl">💬</span>
          )}
          {(state === "idle" || state === "connecting") && (
            <span className="text-3xl text-sage-700">◉</span>
          )}
        </span>
      </button>
      <p className="text-sm text-stone-500">{stateLabels[state]}</p>
      {state === "speaking" && (
        <p className="text-xs text-stone-400">Tap to interrupt</p>
      )}
    </div>
  );
}
