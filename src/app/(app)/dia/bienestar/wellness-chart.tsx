"use client";

import { LineChart } from "@/components/arc/line-chart/line-chart";

export function WellnessChart({ data }: { data: { label: string; water: number; sleep: number }[] }) {
  return (
    <LineChart
      label="Sueño y agua por día"
      height={220}
      categoryLabel="Día"
      formatValue={(v, s) => (s.key === "sleep" ? `${v.toFixed(1)} h` : `${v.toFixed(1)} L`)}
      series={[
        { key: "sleep", label: "Sueño (h)", area: true },
        { key: "water", label: "Agua (L)" },
      ]}
      data={data.map((d, i) => ({ key: String(i), label: d.label, axisLabel: d.label, values: { sleep: d.sleep, water: d.water } }))}
    />
  );
}
