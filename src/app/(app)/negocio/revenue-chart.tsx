"use client";

import { LineChart } from "@/components/arc/line-chart/line-chart";
import { money } from "@/lib/utils";

export function RevenueChart({ data }: { data: { label: string; collected: number; invoiced: number }[] }) {
  return (
    <LineChart
      label="Cobrado y facturado por mes"
      height={240}
      categoryLabel="Mes"
      formatValue={(v) => money(v)}
      formatTick={(v) => money(v, { compact: true })}
      series={[
        { key: "collected", label: "Cobrado", area: true },
        { key: "invoiced", label: "Facturado", dashed: true },
      ]}
      data={data.map((d, i) => ({ key: String(i), label: d.label, axisLabel: d.label, values: { collected: d.collected, invoiced: d.invoiced } }))}
    />
  );
}
