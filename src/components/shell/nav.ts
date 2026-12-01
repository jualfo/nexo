import {
  Sun, Timer, Target, Repeat, CalendarDays, HeartPulse, NotebookPen, BarChart3,
  LayoutDashboard, FileText, Receipt, Wallet, RefreshCcw, Link2, CheckCheck, Users,
  Landmark, CreditCard, ArrowLeftRight, PieChart, Gauge, PiggyBank, Home,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { label: string; href: string; icon: LucideIcon; ready?: boolean };
export type NavModule = { id: "dia" | "negocio" | "finanzas"; label: string; short: string; icon: LucideIcon; items: NavItem[] };

/** Un solo mapa de navegación para el menú lateral, la barra móvil y ⌘K. `ready` = ya construido. */
export const MODULES: NavModule[] = [
  {
    id: "dia",
    label: "Mi día",
    short: "Día",
    icon: Sun,
    items: [
      { label: "Hoy", href: "/dia", icon: Sun, ready: true },
      { label: "Foco", href: "/dia/foco", icon: Timer, ready: true },
      { label: "Metas", href: "/dia/metas", icon: Target, ready: true },
      { label: "Hábitos", href: "/dia/habitos", icon: Repeat, ready: true },
      { label: "Planner", href: "/dia/planner", icon: CalendarDays, ready: true },
      { label: "Bienestar", href: "/dia/bienestar", icon: HeartPulse, ready: true },
      { label: "Diario", href: "/dia/diario", icon: NotebookPen, ready: true },
      { label: "Insights", href: "/dia/insights", icon: BarChart3, ready: true },
    ],
  },
  {
    id: "negocio",
    label: "Negocio",
    short: "Negocio",
    icon: LayoutDashboard,
    items: [
      { label: "Resumen", href: "/negocio", icon: LayoutDashboard, ready: true },
      { label: "Cotizaciones", href: "/negocio/cotizaciones", icon: FileText, ready: true },
      { label: "Facturas", href: "/negocio/facturas", icon: Receipt, ready: true },
      { label: "Pagos", href: "/negocio/pagos", icon: Wallet, ready: true },
      { label: "Recurrentes", href: "/negocio/recurrentes", icon: RefreshCcw, ready: true },
      { label: "Links de pago", href: "/negocio/checkouts", icon: Link2, ready: true },
      { label: "Aprobaciones", href: "/negocio/aprobaciones", icon: CheckCheck, ready: true },
      { label: "Clientes", href: "/negocio/clientes", icon: Users, ready: true },
    ],
  },
  {
    id: "finanzas",
    label: "Finanzas",
    short: "Finanzas",
    icon: Landmark,
    items: [
      { label: "Resumen", href: "/finanzas", icon: Landmark, ready: true },
      { label: "Tarjetas", href: "/finanzas/tarjetas", icon: CreditCard, ready: true },
      { label: "Movimientos", href: "/finanzas/movimientos", icon: ArrowLeftRight, ready: true },
      { label: "Insights", href: "/finanzas/insights", icon: PieChart, ready: true },
      { label: "Presupuestos", href: "/finanzas/presupuestos", icon: Gauge, ready: true },
      { label: "Ahorro", href: "/finanzas/ahorro", icon: PiggyBank, ready: true },
      { label: "Hogar", href: "/finanzas/hogar", icon: Home, ready: true },
    ],
  },
];

export function findCurrent(pathname: string) {
  for (const m of MODULES) {
    const item = [...m.items].sort((a, b) => b.href.length - a.href.length).find((i) => pathname === i.href || pathname.startsWith(i.href + "/"));
    if (item) return { module: m, item };
  }
  return { module: MODULES[0], item: MODULES[0].items[0] };
}
