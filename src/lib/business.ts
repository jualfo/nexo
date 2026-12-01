export const ESTIMATE_STATUS = {
  draft: { label: "Borrador", tone: "neutral" },
  sent: { label: "Enviada", tone: "warning" },
  accepted: { label: "Aceptada", tone: "accent" },
  declined: { label: "Rechazada", tone: "danger" },
} as const;
export type EstimateStatus = keyof typeof ESTIMATE_STATUS;

export const FREQUENCIES = {
  weekly: { label: "Semanal", days: 7, months: 0 },
  monthly: { label: "Mensual", days: 0, months: 1 },
  quarterly: { label: "Trimestral", days: 0, months: 3 },
  yearly: { label: "Anual", days: 0, months: 12 },
} as const;
export type Frequency = keyof typeof FREQUENCIES;

export const APPROVAL_KINDS = {
  refund: "Reembolso",
  expense: "Gasto",
  discount: "Descuento",
  writeoff: "Castigo",
} as const;
export type ApprovalKind = keyof typeof APPROVAL_KINDS;

export const PAYMENT_METHODS = ["Transferencia", "Efectivo", "Tarjeta", "Cheque", "Link de pago"] as const;

/** Estado visible de una factura (vencida se calcula). */
export function invoiceState(status: string, dueAt: string, today: string) {
  if (status === "paid") return { id: "paid", label: "Pagada", tone: "accent" } as const;
  if (status === "void") return { id: "void", label: "Anulada", tone: "neutral" } as const;
  if (status === "draft") return { id: "draft", label: "Borrador", tone: "neutral" } as const;
  if (dueAt.slice(0, 10) < today) return { id: "overdue", label: "Vencida", tone: "danger" } as const;
  return { id: "sent", label: "Enviada", tone: "warning" } as const;
}
