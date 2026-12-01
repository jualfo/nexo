"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip } from "@/components/charts/tooltip";
import { money } from "@/lib/utils";

export function CashflowChart({ data }: { data: { label: string; income: number; spend: number }[] }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barGap={4}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} />
          <YAxis width={56} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} tickFormatter={(v) => money(v, { compact: true })} />
          <Tooltip cursor={{ fill: "var(--surface-2)" }} content={<ChartTooltip format={(v) => money(v)} />} />
          <Bar dataKey="income" name="Entró" fill="var(--chart-1)" radius={[6, 6, 6, 6]} maxBarSize={22} />
          <Bar dataKey="spend" name="Salió" fill="var(--chart-2)" radius={[6, 6, 6, 6]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
