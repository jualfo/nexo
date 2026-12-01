"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { ChartTooltip } from "@/components/charts/tooltip";

export function FocusChart({ data }: { data: { date: string; minutes: number }[] }) {
  const rows = data.map((d) => ({ ...d, label: d.date.slice(8, 10) }));
  return (
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} />
          <Tooltip cursor={{ fill: "var(--surface-2)" }} content={<ChartTooltip format={(v) => `${v} min`} />} />
          <Bar dataKey="minutes" name="Foco" fill="var(--chart-1)" radius={[6, 6, 6, 6]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
