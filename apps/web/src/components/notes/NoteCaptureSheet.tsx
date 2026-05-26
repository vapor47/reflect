"use client";

import { useState } from "react";

interface NoteCaptureSheetProps {
  onSave: (content: string) => void;
  onClose: () => void;
}

export function NoteCaptureSheet({ onSave, onClose }: NoteCaptureSheetProps) {
  const [content, setContent] = useState("");

  return (
    <div className="fixed inset-0 bg-stone-900/30 flex items-end justify-center z-50">
      <div className="bg-white rounded-t-2xl w-full max-w-lg p-6 shadow-xl">
        <h3 className="font-serif text-lg text-sage-800 mb-4">Drop a thought</h3>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Feeling anxious before the meeting..."
          autoFocus
          rows={4}
          className="w-full rounded-xl border border-stone-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sage-300"
        />
        <div className="flex gap-3 mt-4">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-stone-200 text-stone-600 text-sm"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (content.trim()) onSave(content.trim());
            }}
            disabled={!content.trim()}
            className="flex-1 py-2.5 rounded-xl bg-sage-600 text-white text-sm font-medium disabled:opacity-40"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
