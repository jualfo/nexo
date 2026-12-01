"use client";

import { Gauge } from "@/components/arc/gauge/gauge";

export function CollectionsGauge({ value, detail }: { value: number; detail: string }) {
  return (
    <Gauge
      value={value}
      label="Salud de cobros"
      detail={detail}
      thresholds={[
        { from: 0, tone: "danger", label: "Atención" },
        { from: 50, tone: "warning", label: "Regular" },
        { from: 80, tone: "success", label: "Sana" },
      ]}
    />
  );
}
