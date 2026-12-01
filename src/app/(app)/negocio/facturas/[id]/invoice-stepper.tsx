"use client";

import { Stepper } from "@/components/arc/stepper/stepper";

export function InvoiceStepper({ steps, current }: { steps: { id: string; label: string; description?: string; error?: string }[]; current: number }) {
  return <Stepper steps={steps} current={current} label="Estado de la factura" completeLabel="Factura pagada" compact />;
}
