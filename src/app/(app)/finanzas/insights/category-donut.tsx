"use client";

import { DonutChart } from "@/components/arc/donut-chart/donut-chart";
import { CATEGORY_COLORS } from "@/lib/finance";
import { money } from "@/lib/utils";

export function CategoryDonut({ data }: { data: { category: string; spent: number }[] }) {
  return (
    <DonutChart
      label="Gasto por categoría"
      totalLabel="Gastado"
      emptyLabel="Sin gastos este mes"
      otherLabel="Otras"
      formatValue={(v) => money(v)}
      size={180}
      legend={false}
      maxSegments={7}
      data={data.map((d) => ({ key: d.category, label: d.category, value: d.spent, color: CATEGORY_COLORS[d.category] }))}
    />
  );
}
