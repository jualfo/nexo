export const CATEGORIES = [
  "Supermercado", "Restaurantes", "Servicios", "Transporte", "Salud", "Suscripciones", "Hogar", "Educación", "Ocio", "Ropa", "Otros",
] as const;

export const INCOME_CATEGORIES = ["Ingresos", "Ahorro", "Reembolso", "Otros ingresos"] as const;

export const ACCOUNT_KINDS = {
  checking: "Corriente",
  savings: "Ahorros",
  credit: "Crédito",
  cash: "Efectivo",
} as const;
export type AccountKind = keyof typeof ACCOUNT_KINDS;

/** Paleta de categorías: tonos de la misma familia para no pelear con el acento. */
export const CATEGORY_COLORS: Record<string, string> = {
  Supermercado: "#2c6a55", Restaurantes: "#c2773b", Servicios: "#5b7fa6", Transporte: "#8a6fb0", Salud: "#c0565b",
  Suscripciones: "#6f8f3a", Hogar: "#b08a3e", Educación: "#3e8a8a", Ocio: "#a85f8f", Ropa: "#7a7466", Otros: "#9c978b",
};

export function monthRange(ym?: string) {
  const now = new Date();
  const [y, m] = ym && /^\d{4}-\d{2}$/.test(ym) ? ym.split("-").map(Number) : [now.getFullYear(), now.getMonth() + 1];
  const start = `${y}-${String(m).padStart(2, "0")}-01`;
  const endDate = new Date(Date.UTC(y, m, 0));
  const end = endDate.toISOString().slice(0, 10);
  const prev = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
  const next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);
  return { ym: start.slice(0, 7), start, end, prev, next, days: endDate.getUTCDate() };
}
