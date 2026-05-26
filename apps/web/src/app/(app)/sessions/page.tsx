"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { apiFetch } from "@/lib/api";

interface Session {
  id: string;
  mode: string;
  title: string | null;
  startedAt: string;
  endedAt: string | null;
}

export default function SessionsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["sessions"],
    queryFn: () => apiFetch<{ sessions: Session[] }>("/v1/sessions"),
  });

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <h1 className="font-serif text-2xl text-sage-800 mb-2">Sessions</h1>
      <p className="text-sm text-stone-500 mb-8">
        Your conversation history with Reflect.
      </p>

      {isLoading && <p className="text-stone-400 text-sm">Loading...</p>}

      <div className="space-y-2">
        {data?.sessions.map((session) => (
          <Link
            key={session.id}
            href={`/chat?session=${session.id}`}
            className="block p-4 rounded-xl bg-white border border-stone-200 hover:border-sage-300 transition-colors"
          >
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-stone-700 capitalize">
                {session.mode} session
              </span>
              <span className="text-xs text-stone-400">
                {new Date(session.startedAt).toLocaleDateString()}
              </span>
            </div>
            {session.endedAt ? (
              <span className="text-xs text-sage-600 mt-1">Completed</span>
            ) : (
              <span className="text-xs text-amber-600 mt-1">In progress</span>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
