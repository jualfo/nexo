"use client";

import { ActivityHeatmap } from "@/components/arc/activity-heatmap/activity-heatmap";

export function HabitsHeatmap({ days, period }: { days: { date: string; count: number }[]; period: string }) {
  return (
    <ActivityHeatmap
      days={days}
      label="Hábitos cumplidos por día"
      period={period}
      unit={{ one: "hábito cumplido", other: "hábitos cumplidos" }}
      weekStartsOn={1}
      locale="es-DO"
    />
  );
}
