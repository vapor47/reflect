"use client";

import { useQuery } from "@tanstack/react-query";
import { MoodChart } from "@/components/insights/MoodChart";
import { InsightClusterGrid } from "@/components/insights/InsightClusterGrid";
import { apiFetch } from "@/lib/api";

interface Insight {
  id: string;
  title: string;
  description: string;
  confidence: number;
}

interface Mood {
  score: number;
  label: string | null;
  createdAt: string;
}

export default function InsightsPage() {
  const { data: insightsData } = useQuery({
    queryKey: ["insights"],
    queryFn: () =>
      apiFetch<{
        insights: Insight[];
        recentSummaries: Array<{ summary: string; keyThemes: string[] }>;
      }>("/v1/insights"),
  });

  const { data: moodData } = useQuery({
    queryKey: ["mood"],
    queryFn: () => apiFetch<{ moods: Mood[] }>("/v1/mood"),
  });

  const { data: clustersData } = useQuery({
    queryKey: ["note-clusters"],
    queryFn: () =>
      apiFetch<{
        clusters: Array<{
          id: string;
          label: string;
          description: string | null;
          noteCount: number;
        }>;
      }>("/v1/notes/clusters"),
  });

  const chartData =
    moodData?.moods
      .slice()
      .reverse()
      .map((m) => ({
        date: new Date(m.createdAt).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        }),
        score: m.score,
        label: m.label,
      })) ?? [];

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <h1 className="font-serif text-2xl text-sage-800 mb-2">Insights</h1>
      <p className="text-sm text-stone-500 mb-8">
        Patterns emerging from your reflections over time.
      </p>

      <section className="mb-10 p-6 rounded-xl bg-white border border-stone-200">
        <h2 className="text-sm font-medium text-stone-600 mb-4">Mood over time</h2>
        <MoodChart data={chartData} />
      </section>

      {clustersData?.clusters && clustersData.clusters.length > 0 && (
        <section className="mb-10">
          <h2 className="text-sm font-medium text-stone-600 mb-4">
            Note themes
          </h2>
          <InsightClusterGrid clusters={clustersData.clusters} />
        </section>
      )}

      <section className="mb-10">
        <h2 className="text-sm font-medium text-stone-600 mb-4">Patterns</h2>
        <div className="space-y-3">
          {insightsData?.insights.map((insight) => (
            <div
              key={insight.id}
              className="p-4 rounded-xl bg-white border border-stone-200"
            >
              <h3 className="font-medium text-sage-800 text-sm">
                {insight.title}
              </h3>
              <p className="text-sm text-stone-600 mt-1 leading-relaxed">
                {insight.description}
              </p>
            </div>
          ))}
          {insightsData?.insights.length === 0 && (
            <p className="text-sm text-stone-400">
              Insights will appear as you build your reflection history.
            </p>
          )}
        </div>
      </section>

      {insightsData?.recentSummaries && insightsData.recentSummaries.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-stone-600 mb-4">
            Recent session summaries
          </h2>
          <div className="space-y-3">
            {insightsData.recentSummaries.map((s, i) => (
              <div
                key={i}
                className="p-4 rounded-xl bg-sage-50/50 border border-sage-100"
              >
                <p className="text-sm text-stone-700">{s.summary}</p>
                {s.keyThemes?.length > 0 && (
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {s.keyThemes.map((t) => (
                      <span
                        key={t}
                        className="text-xs bg-white text-sage-600 px-2 py-0.5 rounded border border-sage-100"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
