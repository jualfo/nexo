"use client";

import { LineChart } from "@/components/arc/line-chart/line-chart";
import { money } from "@/lib/utils";

export function CashflowChart({ data }: { data: { label: string; income: number; spend: number }[] }) {
  return (
    <LineChart
      label="Entradas y salidas por mes"
      height={240}
      categoryLabel="Mes"
      formatValue={(v) => money(v)}
      formatTick={(v) => money(v, { compact: true })}
      series={[
        { key: "income", label: "Entró", area: true },
        { key: "spend", label: "Salió" },
      ]}
      data={data.map((d, i) => ({ key: String(i), label: d.label, axisLabel: d.label, values: { income: d.income, spend: d.spend } }))}
    />
  );
}
