import type { Metadata } from "next";
import { one, query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { money, pct, shortDate } from "@/lib/utils";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Reveal } from "@/components/ui/reveal";
import { RevenueChart } from "./revenue-chart";

export const metadata: Metadata = { title: "Negocio" };

type Invoice = { id: number; number: string; title: string; amount: number; status: string; due_at: string; client: string; overdue: number };

export default async function NegocioPage() {
  const u = await requireUser();

  const [totals, months, recent, topClients, estimates] = await Promise.all([
    one<{ collected: number; outstanding: number; overdue: number; overdue_n: number; avg_days: number | null }>(
      `SELECT
         COALESCE(SUM(CASE WHEN status='paid' AND YEAR(paid_at)=YEAR(CURDATE()) THEN amount END),0) AS collected,
         COALESCE(SUM(CASE WHEN status='sent' THEN amount END),0) AS outstanding,
         COALESCE(SUM(CASE WHEN status='sent' AND due_at < CURDATE() THEN amount END),0) AS overdue,
         COUNT(CASE WHEN status='sent' AND due_at < CURDATE() THEN 1 END) AS overdue_n,
         AVG(CASE WHEN status='paid' AND paid_at >= DATE_SUB(CURDATE(), INTERVAL 90 DAY) THEN DATEDIFF(paid_at, issued_at) END) AS avg_days
       FROM invoices WHERE user_id = ?`,
      [u.uid],
    ),
    query<{ ym: string; collected: number; invoiced: number }>(
      `SELECT m.ym,
         COALESCE((SELECT SUM(amount) FROM invoices WHERE user_id = ? AND status='paid' AND DATE_FORMAT(paid_at,'%Y-%m') = m.ym),0) AS collected,
         COALESCE((SELECT SUM(amount) FROM invoices WHERE user_id = ? AND status<>'void' AND DATE_FORMAT(issued_at,'%Y-%m') = m.ym),0) AS invoiced
       FROM (
         SELECT DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL n MONTH), '%Y-%m') AS ym
         FROM (SELECT 0 n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5
               UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9 UNION SELECT 10 UNION SELECT 11) k
       ) m ORDER BY m.ym`,
      [u.uid, u.uid],
    ),
    query<Invoice>(
      `SELECT i.id, i.number, i.title, i.amount, i.status, i.due_at, c.name AS client,
              (i.status='sent' AND i.due_at < CURDATE()) AS overdue
       FROM invoices i JOIN clients c ON c.id = i.client_id
       WHERE i.user_id = ? ORDER BY i.issued_at DESC, i.id DESC LIMIT 6`,
      [u.uid],
    ),
    query<{ name: string; total: number }>(
      `SELECT c.name, SUM(i.amount) AS total FROM invoices i JOIN clients c ON c.id = i.client_id
       WHERE i.user_id = ? AND i.status='paid' AND i.paid_at >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
       GROUP BY c.id ORDER BY total DESC LIMIT 5`,
      [u.uid],
    ),
    one<{ open_n: number; open_amount: number; accepted: number; declined: number; to_invoice: number }>(
      `SELECT COUNT(CASE WHEN status IN ('draft','sent') THEN 1 END) AS open_n,
              COALESCE(SUM(CASE WHEN status IN ('draft','sent') THEN amount END),0) AS open_amount,
              COUNT(CASE WHEN status='accepted' THEN 1 END) AS accepted,
              COUNT(CASE WHEN status='declined' THEN 1 END) AS declined,
              COALESCE(SUM(CASE WHEN status='accepted' THEN amount END),0) AS to_invoice
       FROM estimates WHERE user_id = ?`,
      [u.uid],
    ),
  ]);

  const t = totals ?? { collected: 0, outstanding: 0, overdue: 0, overdue_n: 0, avg_days: null };
  const e = estimates ?? { open_n: 0, open_amount: 0, accepted: 0, declined: 0, to_invoice: 0 };
  const winRate = pct(e.accepted, e.accepted + e.declined);
  const health = Math.max(0, 100 - pct(t.overdue, t.outstanding || 1));
  const topMax = Math.max(1, ...topClients.map((c) => Number(c.total)));
  const monthLabel = (ym: string) => new Intl.DateTimeFormat("es-DO", { month: "short" }).format(new Date(`${ym}-15T12:00:00`));

  return (
    <div className="space-y-6">
      <Reveal>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Negocio</h1>
        <p className="mt-1 text-muted">
          {t.overdue_n > 0 ? (
            <>
              <span className="font-medium text-danger">{t.overdue_n} facturas vencidas</span> por {money(t.overdue)}.
            </>
          ) : (
            "Todo al día: no hay facturas vencidas."
          )}
        </p>
      </Reveal>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Reveal i={1}><Stat label="Cobrado este año" value={money(t.collected)} tone="accent" /></Reveal>
        <Reveal i={2}><Stat label="Por cobrar" value={money(t.outstanding)} sub={t.avg_days ? `Cobras en ${Math.round(t.avg_days)} días de media` : undefined} /></Reveal>
        <Reveal i={3}><Stat label="Vencido" value={money(t.overdue)} sub={`${t.overdue_n} facturas`} tone={t.overdue_n ? "danger" : "default"} /></Reveal>
        <Reveal i={4}><Stat label="Cotizaciones abiertas" value={money(e.open_amount)} sub={`${e.open_n} abiertas · ${winRate}% aceptadas`} tone="warning" /></Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Reveal i={5} className="xl:col-span-2">
          <Card className="h-full">
            <CardHeader title="Cobrado vs facturado" hint="Últimos 12 meses" />
            <RevenueChart data={months.map((m) => ({ label: monthLabel(m.ym), collected: Number(m.collected), invoiced: Number(m.invoiced) }))} />
          </Card>
        </Reveal>
        <Reveal i={6}>
          <Card className="flex h-full flex-col">
            <CardHeader title="Salud de cobros" />
            <div className="flex items-end gap-3">
              <p className="text-5xl font-semibold tabular-nums tracking-tight">{health}</p>
              <p className="pb-2 text-sm text-muted">de 100</p>
            </div>
            <Progress value={health} tone={health > 80 ? "accent" : health > 50 ? "warning" : "danger"} className="mt-3" />
            <ul className="mt-5 space-y-2 text-sm">
              <li className="flex justify-between"><span className="text-muted">Pendiente sin vencer</span><span className="tabular-nums">{money(t.outstanding - t.overdue)}</span></li>
              <li className="flex justify-between"><span className="text-muted">Vencido</span><span className="tabular-nums text-danger">{money(t.overdue)}</span></li>
              <li className="flex justify-between"><span className="text-muted">Aceptado por facturar</span><span className="tabular-nums">{money(e.to_invoice)}</span></li>
            </ul>
          </Card>
        </Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Reveal i={7} className="xl:col-span-2">
          <Card>
            <CardHeader title="Facturas recientes" />
            <div className="-mx-2 divide-y">
              {recent.map((inv) => {
                const status = inv.overdue ? (["Vencida", "danger"] as const)
                  : inv.status === "paid" ? (["Pagada", "accent"] as const)
                  : inv.status === "sent" ? (["Enviada", "warning"] as const)
                  : (["Borrador", "neutral"] as const);
                return (
                  <div key={inv.id} className="flex items-center gap-3 px-2 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{inv.client}</p>
                      <p className="truncate text-xs text-muted">{inv.number} · {inv.title} · vence {shortDate(inv.due_at)}</p>
                    </div>
                    <Badge tone={status[1]}>{status[0]}</Badge>
                    <p className="w-28 text-right text-sm font-medium tabular-nums">{money(inv.amount)}</p>
                  </div>
                );
              })}
              {!recent.length && <p className="px-2 py-6 text-sm text-muted">Aún no hay facturas.</p>}
            </div>
          </Card>
        </Reveal>
        <Reveal i={8}>
          <Card className="h-full">
            <CardHeader title="Mejores clientes" hint="Cobrado en 12 meses" />
            <ul className="space-y-3.5">
              {topClients.map((c) => (
                <li key={c.name} className="space-y-1.5">
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="truncate">{c.name}</span>
                    <span className="tabular-nums text-muted">{money(Number(c.total), { compact: true })}</span>
                  </div>
                  <Progress value={pct(Number(c.total), topMax)} />
                </li>
              ))}
            </ul>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
