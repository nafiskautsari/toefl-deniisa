"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function ScoreChart({ data }: { data: { n: number; date: string; score: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -8 }}>
        <CartesianGrid stroke="#f1f1f4" vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#6b7280" }} tickLine={false} axisLine={{ stroke: "#e5e7eb" }} />
        <YAxis domain={[310, 677]} ticks={[310, 400, 450, 500, 550, 600, 677]} tick={{ fontSize: 12, fill: "#6b7280" }} tickLine={false} axisLine={false} />
        <Tooltip
          contentStyle={{ borderRadius: 12, border: "1px solid #fde7ef", fontSize: 13 }}
          formatter={(v) => [v, "Score"]}
          labelFormatter={(l) => `Test on ${l}`}
        />
        <Line type="monotone" dataKey="score" stroke="#e8457c" strokeWidth={2.5} dot={{ r: 4, fill: "#e8457c" }} activeDot={{ r: 6 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
