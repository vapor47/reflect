"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { MemoryCard } from "@/components/memory/MemoryCard";
import { apiFetch } from "@/lib/api";

interface Memory {
  id: string;
  content: string;
  type: string;
  pinned: boolean;
}

export default function MemoryPage() {
  const [newContent, setNewContent] = useState("");
  const [newType, setNewType] = useState("theme");
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["memory"],
    queryFn: () => apiFetch<{ memories: Memory[] }>("/v1/memory"),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch("/v1/memory", {
        method: "POST",
        body: JSON.stringify({
          content: newContent,
          type: newType,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["memory"] });
      setNewContent("");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/v1/memory/${id}`, { method: "DELETE" }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["memory"] }),
  });

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <h1 className="font-serif text-2xl text-sage-800 mb-2">Memory</h1>
      <p className="text-sm text-stone-500 mb-8">
        What Reflect remembers about you. Edit or forget anything.
      </p>

      <div className="mb-8 p-4 rounded-xl bg-white border border-stone-200">
        <textarea
          value={newContent}
          onChange={(e) => setNewContent(e.target.value)}
          placeholder="Add something you want Reflect to remember..."
          rows={2}
          className="w-full text-sm border-0 focus:outline-none resize-none"
        />
        <div className="flex gap-3 mt-3 items-center">
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value)}
            className="text-xs border border-stone-200 rounded-lg px-2 py-1"
          >
            <option value="theme">Theme</option>
            <option value="relationship">Relationship</option>
            <option value="goal">Goal</option>
            <option value="event">Event</option>
            <option value="preference">Preference</option>
          </select>
          <button
            onClick={() => createMutation.mutate()}
            disabled={!newContent.trim()}
            className="ml-auto px-4 py-1.5 rounded-lg bg-sage-600 text-white text-xs disabled:opacity-40"
          >
            Add memory
          </button>
        </div>
      </div>

      {isLoading && <p className="text-stone-400 text-sm">Loading...</p>}

      <div className="space-y-3">
        {data?.memories.map((memory) => (
          <MemoryCard
            key={memory.id}
            id={memory.id}
            content={memory.content}
            type={memory.type}
            pinned={memory.pinned}
            onDelete={(id) => deleteMutation.mutate(id)}
          />
        ))}
      </div>
    </div>
  );
}
