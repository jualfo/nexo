import type { Metadata } from "next";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { money, pct, todayISO } from "@/lib/utils";
import { addDays, fmt, weekStart } from "@/lib/dates";
import { CATEGORY_COLORS, monthRange } from "@/lib/finance";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { MonthNav } from "@/components/ui/month-nav";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { SpendHeatmap } from "./spend-heatmap";

export const metadata: Metadata = { title: "Insights de gasto" };

export default async function FinanzasInsightsPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const u = await requireUser();
  const { m } = await searchParams;
  const r = monthRange(m);
  const prev = monthRange(r.prev);
  const today = todayISO();
  const heatStart = weekStart(addDays(today, -7 * 11));

  const [byCat, prevByCat, byMember, daily, totals] = await Promise.all([
    query<{ category: string; spent: number; n: number }>(
      "SELECT category, SUM(-amount) AS spent, COUNT(*) AS n FROM transactions WHERE user_id = ? AND amount < 0 AND occurred_at BETWEEN ? AND ? GROUP BY category ORDER BY spent DESC",
      [u.uid, r.start, r.end],
    ),
    query<{ category: string; spent: number }>(
      "SELECT category, SUM(-amount) AS spent FROM transactions WHERE user_id = ? AND amount < 0 AND occurred_at BETWEEN ? AND ? GROUP BY category",
      [u.uid, prev.start, prev.end],
    ),
    query<{ name: string | null; spent: number }>(
      `SELECT m.name, SUM(-t.amount) AS spent FROM transactions t LEFT JOIN household_members m ON m.id = t.member_id
       WHERE t.user_id = ? AND t.amount < 0 AND t.occurred_at BETWEEN ? AND ? GROUP BY m.id, m.name ORDER BY spent DESC`,
      [u.uid, r.start, r.end],
    ),
    query<{ d: string; spent: number }>(
      "SELECT occurred_at AS d, SUM(-amount) AS spent FROM transactions WHERE user_id = ? AND amount < 0 AND occurred_at >= ? GROUP BY occurred_at",
      [u.uid, heatStart],
    ),
    query<{ income: number; spend: number }>(
      "SELECT SUM(CASE WHEN amount > 0 AND category <> 'Ahorro' THEN amount ELSE 0 END) AS income, SUM(CASE WHEN amount < 0 THEN -amount ELSE 0 END) AS spend FROM transactions WHERE user_id = ? AND occurred_at BETWEEN ? AND ?",
      [u.uid, r.start, r.end],
    ),
  ]);

  const spend = Number(totals[0]?.spend ?? 0);
  const income = Number(totals[0]?.income ?? 0);
  const savingsRate = income ? Math.round(((income - spend) / income) * 100) : 0;
  const prevMap = new Map(prevByCat.map((c) => [c.category, Number(c.spent)]));
  const prevTotal = prevByCat.reduce((s, c) => s + Number(c.spent), 0);
  const change = prevTotal ? Math.round(((spend - prevTotal) / prevTotal) * 100) : null;
  const top = byCat[0];
  const isCurrent = r.ym === today.slice(0, 7);
  const daysElapsed = isCurrent ? Number(today.slice(8, 10)) : r.days;
  const memberMax = Math.max(1, ...byMember.map((x) => Number(x.spent)));

  const dailyMap = new Map(daily.map((d) => [String(d.d).slice(0, 10), Number(d.spent)]));
  const weeks = Array.from({ length: 12 }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(heatStart, w * 7 + d);
      return { date, spent: date > today ? null : dailyMap.get(date) ?? 0 };
    }),
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Insights de gasto" description="En qué se va el dinero y cómo cambia de un mes a otro." action={<MonthNav base="/finanzas/insights" {...r} />} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Reveal i={1}><Stat label="Gastado" value={money(spend)} sub={change == null ? undefined : `${change >= 0 ? "+" : ""}${change}% vs. mes anterior`} tone={change != null && change > 10 ? "warning" : "default"} /></Reveal>
        <Reveal i={2}><Stat label="Promedio diario" value={money(spend / Math.max(1, daysElapsed))} /></Reveal>
        <Reveal i={3}><Stat label="Tasa de ahorro" value={`${savingsRate}%`} tone={savingsRate >= 20 ? "accent" : savingsRate < 0 ? "danger" : "default"} sub="de lo que entró" /></Reveal>
        <Reveal i={4}><Stat label="Mayor categoría" value={top?.category ?? "—"} sub={top ? `${money(Number(top.spent))} · ${pct(Number(top.spent), spend)}%` : undefined} /></Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Reveal i={5} className="xl:col-span-2">
          <Card className="h-full">
            <CardHeader title="Por categoría" hint="Comparado con el mes anterior" />
            {spend > 0 && (
              <div className="mb-5 flex h-3 overflow-hidden rounded-full">
                {byCat.map((c) => (
                  <span key={c.category} title={c.category} style={{ width: `${(Number(c.spent) / spend) * 100}%`, background: CATEGORY_COLORS[c.category] ?? "var(--muted)" }} />
                ))}
              </div>
            )}
            <ul className="divide-y">
              {byCat.map((c) => {
                const before = prevMap.get(c.category) ?? 0;
                const delta = before ? Math.round(((Number(c.spent) - before) / before) * 100) : null;
                return (
                  <li key={c.category} className="flex items-center gap-3 py-2.5 text-sm">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CATEGORY_COLORS[c.category] ?? "var(--muted)" }} />
                    <span className="min-w-0 flex-1 truncate">{c.category}</span>
                    <span className="hidden text-xs text-muted sm:inline">{c.n} mov.</span>
                    {delta != null && (
                      <span className={`w-14 text-right text-xs tabular-nums ${delta > 0 ? "text-warning" : "text-accent"}`}>
                        {delta > 0 ? "▲" : "▼"} {Math.abs(delta)}%
                      </span>
                    )}
                    <span className="w-24 text-right font-medium tabular-nums">{money(Number(c.spent))}</span>
                  </li>
                );
              })}
              {!byCat.length && <p className="py-6 text-center text-sm text-muted">Sin gastos este mes.</p>}
            </ul>
          </Card>
        </Reveal>
        <Reveal i={6}>
          <Card className="h-full">
            <CardHeader title="¿Quién gastó?" />
            <ul className="space-y-3.5">
              {byMember.map((x) => (
                <li key={x.name ?? "—"} className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span>{x.name ?? "Sin asignar"}</span>
                    <span className="tabular-nums text-muted">{money(Number(x.spent))}</span>
                  </div>
                  <Progress value={pct(Number(x.spent), memberMax)} />
                </li>
              ))}
              {!byMember.length && <p className="text-sm text-muted">Sin gastos este mes.</p>}
            </ul>
            <p className="mt-4 text-xs text-muted">Asigna personas en Hogar y al registrar cada movimiento.</p>
          </Card>
        </Reveal>
      </div>

      <Reveal i={7}>
        <Card>
          <CardHeader title="Gasto por día" hint={`Últimas 12 semanas · desde el ${fmt(heatStart, { day: "numeric", month: "short" })}`} />
          <SpendHeatmap weeks={weeks} />
        </Card>
      </Reveal>
    </div>
  );
}
