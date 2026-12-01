"use client";

import { BarChart } from "@/components/arc/bar-chart/bar-chart";

const day = (d: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("es-DO", { timeZone: "UTC", ...opts }).format(new Date(`${d}T12:00:00Z`));

export function FocusChart({ data }: { data: { date: string; minutes: number }[] }) {
  const period = data.length ? `${day(data[0].date, { day: "numeric", month: "short" })} – ${day(data[data.length - 1].date, { day: "numeric", month: "short" })}` : "";
  return (
    <BarChart
      label="Minutos de foco"
      period={period}
      unit="min"
      categoryLabel="Día"
      averageLabel="Promedio diario"
      data={data.map((d) => ({
        key: d.date,
        label: day(d.date, { weekday: "long", day: "numeric", month: "long" }),
        axisLabel: day(d.date, { day: "numeric" }),
        value: d.minutes,
      }))}
    />
  );
}
