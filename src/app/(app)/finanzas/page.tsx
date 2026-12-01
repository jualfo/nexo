import type { Metadata } from "next";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { money, pct, shortDate } from "@/lib/utils";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Reveal } from "@/components/ui/reveal";
import { CashflowChart } from "./cashflow-chart";
import { AccountCards } from "./account-cards";

export const metadata: Metadata = { title: "Finanzas" };

export default async function FinanzasPage() {
  const u = await requireUser();

  const [accounts, months, categories, goals, recent] = await Promise.all([
    query<{ id: number; name: string; kind: string; last4: string | null; balance: number }>(
      `SELECT a.id, a.name, a.kind, a.last4, a.opening_balance + COALESCE(SUM(t.amount),0) AS balance
       FROM accounts a LEFT JOIN transactions t ON t.account_id = a.id
       WHERE a.user_id = ? GROUP BY a.id ORDER BY a.id`,
      [u.uid],
    ),
    query<{ ym: string; income: number; spend: number }>(
      `SELECT DATE_FORMAT(occurred_at,'%Y-%m') AS ym,
              SUM(CASE WHEN amount > 0 AND category NOT IN ('Ahorro') THEN amount ELSE 0 END) AS income,
              SUM(CASE WHEN amount < 0 THEN -amount ELSE 0 END) AS spend
       FROM transactions
       WHERE user_id = ? AND occurred_at >= DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 5 MONTH), '%Y-%m-01')
       GROUP BY ym ORDER BY ym`,
      [u.uid],
    ),
    query<{ category: string; spent: number; monthly_limit: number | null }>(
      `SELECT c.category, c.spent, b.monthly_limit FROM (
         SELECT category, SUM(-amount) AS spent FROM transactions
         WHERE user_id = ? AND amount < 0 AND occurred_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
         GROUP BY category
       ) c LEFT JOIN budgets b ON b.user_id = ? AND b.category = c.category
       ORDER BY c.spent DESC`,
      [u.uid, u.uid],
    ),
    query<{ id: number; name: string; target: number; saved: number; due_date: string | null }>(
      "SELECT id, name, target, saved, due_date FROM savings_goals WHERE user_id = ? ORDER BY due_date IS NULL, due_date",
      [u.uid],
    ),
    query<{ id: number; description: string; category: string; amount: number; occurred_at: string }>(
      "SELECT id, description, category, amount, occurred_at FROM transactions WHERE user_id = ? ORDER BY occurred_at DESC, id DESC LIMIT 6",
      [u.uid],
    ),
  ]);

  const budgets = await query<{ total: number }>("SELECT COALESCE(SUM(monthly_limit),0) AS total FROM budgets WHERE user_id = ?", [u.uid]);

  const total = accounts.filter((a) => a.kind !== "credit").reduce((s, a) => s + Number(a.balance), 0);
  const thisMonth = months.at(-1) ?? { income: 0, spend: 0 };
  const spentBudgeted = categories.filter((c) => c.monthly_limit != null).reduce((s, c) => s + Number(c.spent), 0);
  const budgetTotal = Number(budgets[0]?.total ?? 0);
  const now = new Date();
  const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  const safeToday = Math.max(0, (budgetTotal - spentBudgeted) / daysLeft);
  const monthLabel = (ym: string) => new Intl.DateTimeFormat("es-DO", { month: "short" }).format(new Date(`${ym}-15T12:00:00`));

  return (
    <div className="space-y-6">
      <Reveal>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Finanzas</h1>
        <p className="mt-1 text-muted">
          Puedes gastar <span className="font-medium text-foreground">{money(safeToday)}</span> hoy sin pasarte del presupuesto · quedan {daysLeft} días del mes.
        </p>
      </Reveal>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Reveal i={1}><Stat label="Saldo disponible" value={money(total)} tone="accent" sub={`${accounts.length} cuentas`} /></Reveal>
        <Reveal i={2}><Stat label="Entró este mes" value={money(Number(thisMonth.income))} /></Reveal>
        <Reveal i={3}><Stat label="Salió este mes" value={money(Number(thisMonth.spend))} /></Reveal>
        <Reveal i={4}>
          <Stat
            label="Presupuesto usado"
            value={`${pct(spentBudgeted, budgetTotal)}%`}
            sub={`${money(spentBudgeted)} de ${money(budgetTotal)}`}
            tone={pct(spentBudgeted, budgetTotal) > 90 ? "danger" : "default"}
          />
        </Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Reveal i={5} className="xl:col-span-2">
          <Card className="h-full">
            <CardHeader title="Cuentas" hint="Toca una tarjeta para girarla" />
            <AccountCards accounts={accounts.map((a) => ({ ...a, balance: Number(a.balance) }))} />
          </Card>
        </Reveal>
        <Reveal i={6} className="xl:col-span-3">
          <Card className="h-full">
            <CardHeader title="Entradas y salidas" hint="Últimos 6 meses" />
            <CashflowChart data={months.map((m) => ({ label: monthLabel(m.ym), income: Number(m.income), spend: Number(m.spend) }))} />
          </Card>
        </Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Reveal i={7}>
          <Card className="h-full">
            <CardHeader title="Gasto del mes" hint="Contra tu presupuesto" />
            <ul className="space-y-3.5">
              {categories.map((c) => {
                const p = c.monthly_limit ? pct(Number(c.spent), Number(c.monthly_limit)) : 0;
                return (
                  <li key={c.category} className="space-y-1.5">
                    <div className="flex justify-between gap-2 text-sm">
                      <span>{c.category}</span>
                      <span className="tabular-nums text-muted">
                        {money(Number(c.spent))}
                        {c.monthly_limit ? ` / ${money(Number(c.monthly_limit), { compact: true })}` : ""}
                      </span>
                    </div>
                    <Progress value={c.monthly_limit ? p : 100} tone={p >= 100 ? "danger" : p > 80 ? "warning" : "accent"} />
                  </li>
                );
              })}
              {!categories.length && <p className="text-sm text-muted">Sin gastos este mes.</p>}
            </ul>
          </Card>
        </Reveal>
        <Reveal i={8}>
          <Card className="h-full">
            <CardHeader title="Metas de ahorro" />
            <div className="grid grid-cols-3 gap-3">
              {goals.slice(0, 3).map((g) => {
                const p = pct(Number(g.saved), Number(g.target));
                return (
                  <div key={g.id} className="flex flex-col items-center gap-2 text-center">
                    <div className="relative h-32 w-12 overflow-hidden rounded-full border bg-surface-2">
                      <div
                        className="absolute inset-x-0 bottom-0 rounded-full bg-accent transition-[height] duration-700"
                        style={{ height: `${p}%` }}
                      />
                    </div>
                    <p className="text-xs font-medium leading-tight">{g.name}</p>
                    <p className="text-[11px] tabular-nums text-muted">{p}%</p>
                  </div>
                );
              })}
            </div>
            {!goals.length && <p className="text-sm text-muted">Aún no tienes metas de ahorro.</p>}
          </Card>
        </Reveal>
        <Reveal i={9}>
          <Card className="h-full">
            <CardHeader title="Movimientos recientes" />
            <ul className="-mx-2 divide-y">
              {recent.map((t) => (
                <li key={t.id} className="flex items-center gap-3 px-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{t.description}</p>
                    <p className="text-xs text-muted">{t.category} · {shortDate(t.occurred_at)}</p>
                  </div>
                  <p className={`text-sm font-medium tabular-nums ${Number(t.amount) > 0 ? "text-accent-strong" : ""}`}>
                    {Number(t.amount) > 0 ? "+" : ""}
                    {money(Number(t.amount))}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
