"use client";

import { LineChart } from "@/components/arc/line-chart/line-chart";

export function HabitsChart({ data }: { data: { label: string; pct: number }[] }) {
  return (
    <LineChart
      label="Hábitos cumplidos"
      unit="%"
      height={220}
      legend={false}
      categoryLabel="Día"
      formatTick={(v) => `${v}%`}
      series={[{ key: "pct", label: "Cumplidos", area: true }]}
      data={data.map((d, i) => ({ key: String(i), label: d.label, axisLabel: d.label, values: { pct: d.pct } }))}
    />
  );
}
