"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip } from "@/components/charts/tooltip";

export function HabitsChart({ data }: { data: { label: string; pct: number }[] }) {
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="fill-habits" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.25} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} tick={{ fill: "var(--muted)", fontSize: 11 }} />
          <YAxis width={36} domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
          <Tooltip content={<ChartTooltip format={(v) => `${v}%`} />} />
          <Area type="monotone" dataKey="pct" name="Cumplidos" stroke="var(--chart-1)" strokeWidth={2} fill="url(#fill-habits)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
