"use client";

interface Cluster {
  id: string;
  label: string;
  description: string | null;
  noteCount: number;
}

export function InsightClusterGrid({ clusters }: { clusters: Cluster[] }) {
  if (clusters.length === 0) return null;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {clusters.map((cluster) => (
        <div
          key={cluster.id}
          className="p-4 rounded-xl bg-white border border-stone-200"
        >
          <h3 className="font-medium text-sage-800 text-sm">{cluster.label}</h3>
          {cluster.description && (
            <p className="text-xs text-stone-500 mt-1">{cluster.description}</p>
          )}
          <p className="text-xs text-stone-400 mt-2">
            {cluster.noteCount} notes
          </p>
        </div>
      ))}
    </div>
  );
}
