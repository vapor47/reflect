"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface MoodPoint {
  date: string;
  score: number;
  label?: string | null;
}

export function MoodChart({ data }: { data: MoodPoint[] }) {
  if (data.length === 0) {
    return (
      <p className="text-sm text-stone-400 text-center py-12">
        Mood data will appear as you have conversations.
      </p>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data}>
        <XAxis
          dataKey="date"
          tick={{ fontSize: 11, fill: "#9a8f7e" }}
          tickLine={false}
        />
        <YAxis domain={[0, 1]} tick={{ fontSize: 11, fill: "#9a8f7e" }} />
        <Tooltip
          contentStyle={{
            borderRadius: "8px",
            border: "1px solid #e8e4dd",
            fontSize: "12px",
          }}
        />
        <Line
          type="monotone"
          dataKey="score"
          stroke="#76886a"
          strokeWidth={2}
          dot={{ fill: "#76886a", r: 3 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
