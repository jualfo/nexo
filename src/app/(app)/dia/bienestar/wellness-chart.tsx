"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip } from "@/components/charts/tooltip";

export function WellnessChart({ data }: { data: { label: string; water: number; sleep: number }[] }) {
  return (
    <div className="h-60">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={3} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} />
          <YAxis width={28} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} />
          <Tooltip cursor={{ fill: "var(--surface-2)" }} content={<ChartTooltip format={(v) => v.toFixed(1)} />} />
          <Bar dataKey="sleep" name="Sueño (h)" fill="var(--chart-1)" radius={[5, 5, 5, 5]} maxBarSize={14} />
          <Bar dataKey="water" name="Agua (L)" fill="var(--chart-2)" radius={[5, 5, 5, 5]} maxBarSize={14} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
