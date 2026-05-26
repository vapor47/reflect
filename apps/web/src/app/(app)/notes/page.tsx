"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { NoteCaptureSheet } from "@/components/notes/NoteCaptureSheet";
import { apiFetch } from "@/lib/api";

interface Note {
  id: string;
  content: string | null;
  transcript: string | null;
  source: string;
  moodTags: string[] | null;
  emotionalThemes: string[] | null;
  createdAt: string;
}

export default function NotesPage() {
  const [showCapture, setShowCapture] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["notes"],
    queryFn: () => apiFetch<{ notes: Note[] }>("/v1/notes"),
  });

  const createMutation = useMutation({
    mutationFn: (content: string) =>
      apiFetch("/v1/notes", {
        method: "POST",
        body: JSON.stringify({ content, source: "text" }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      setShowCapture(false);
    },
  });

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-serif text-2xl text-sage-800">Notes</h1>
          <p className="text-sm text-stone-500 mt-1">
            Capture moments without starting a full conversation.
          </p>
        </div>
        <button
          onClick={() => setShowCapture(true)}
          className="px-4 py-2 rounded-xl bg-sage-600 text-white text-sm font-medium hover:bg-sage-700"
        >
          + Drop a thought
        </button>
      </div>

      {isLoading && <p className="text-stone-400 text-sm">Loading...</p>}

      <div className="space-y-3">
        {data?.notes.map((note) => (
          <div
            key={note.id}
            className="p-4 rounded-xl bg-white border border-stone-200"
          >
            <p className="text-sm text-stone-700">
              {note.content ?? note.transcript}
            </p>
            {(note.moodTags?.length ?? 0) > 0 && (
              <div className="flex gap-2 mt-2 flex-wrap">
                {note.moodTags?.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs bg-sage-50 text-sage-600 px-2 py-0.5 rounded"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
            <p className="text-xs text-stone-400 mt-2">
              {new Date(note.createdAt).toLocaleDateString()}
            </p>
          </div>
        ))}
        {data?.notes.length === 0 && !isLoading && (
          <p className="text-center text-stone-400 py-12 text-sm">
            No notes yet. Capture a thought whenever it arises.
          </p>
        )}
      </div>

      {showCapture && (
        <NoteCaptureSheet
          onSave={(content) => createMutation.mutate(content)}
          onClose={() => setShowCapture(false)}
        />
      )}
    </div>
  );
}
