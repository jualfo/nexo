import type { Metadata } from "next";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { money, pct, todayISO } from "@/lib/utils";
import { CATEGORIES, CATEGORY_COLORS, monthRange } from "@/lib/finance";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState, Select } from "@/components/ui/fields";
import { ResetForm } from "@/components/ui/reset-form";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { ComboField, DateField, MoneyField, NumberInputField, SelectField } from "@/components/ui/arc-fields";
import { MobileSheet } from "@/components/ui/mobile-sheet";

import { deleteBudget, saveBudget } from "../actions";

export const metadata: Metadata = { title: "Presupuestos" };

export default async function PresupuestosPage() {
  const u = await requireUser();
  const r = monthRange();
  const today = todayISO();
  const rows = await query<{ id: number; category: string; monthly_limit: number; spent: number }>(
    `SELECT b.id, b.category, b.monthly_limit,
            COALESCE((SELECT SUM(-t.amount) FROM transactions t WHERE t.user_id = b.user_id AND t.category = b.category AND t.amount < 0 AND t.occurred_at BETWEEN ? AND ?),0) AS spent
     FROM budgets b WHERE b.user_id = ? ORDER BY b.monthly_limit DESC`,
    [r.start, r.end, u.uid],
  );

  const day = Number(today.slice(8, 10));
  const monthPct = Math.round((day / r.days) * 100);
  const limit = rows.reduce((s, b) => s + Number(b.monthly_limit), 0);
  const spent = rows.reduce((s, b) => s + Number(b.spent), 0);
  const daysLeft = r.days - day + 1;
  const over = rows.filter((b) => Number(b.spent) > Number(b.monthly_limit)).length;
  const unused = CATEGORIES.filter((c) => !rows.some((b) => b.category === c));

  const form = (
    <ResetForm action={saveBudget} success="Límite guardado" className="space-y-4">
      <SelectField name="category" label="Categoría" defaultValue={unused[0] ?? CATEGORIES[0]} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
      <MoneyField name="monthly_limit" label="Límite mensual" quickAdd={[1000, 5000, 10000]} />
      <Button type="submit" className="w-full">Guardar</Button>
    </ResetForm>
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Presupuestos" description={`Llevas el ${monthPct}% del mes. Un buen ritmo es gastar más o menos lo mismo.`} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Reveal i={1}><Stat label="Presupuesto del mes" value={money(limit)} /></Reveal>
        <Reveal i={2}><Stat label="Gastado" value={money(spent)} sub={`${pct(spent, limit)}% del total`} tone={pct(spent, limit) > monthPct + 10 ? "warning" : "accent"} /></Reveal>
        <Reveal i={3}><Stat label="Puedes gastar por día" value={money(Math.max(0, limit - spent) / daysLeft)} sub={`${daysLeft} días restantes`} /></Reveal>
        <Reveal i={4}><Stat label="Pasados de límite" value={over} tone={over ? "danger" : "default"} /></Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="grid grid-cols-1 content-start gap-4 sm:grid-cols-2 xl:col-span-2">
          {rows.map((b, i) => {
            const p = pct(Number(b.spent), Number(b.monthly_limit));
            const realPct = Number(b.monthly_limit) ? Math.round((Number(b.spent) / Number(b.monthly_limit)) * 100) : 0;
            const tone = realPct >= 100 ? "danger" : realPct > monthPct + 10 ? "warning" : "accent";
            return (
              <Reveal key={b.id} i={i + 5}>
                <Card className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_COLORS[b.category] ?? "var(--muted)" }} />
                    <p className="flex-1 font-semibold">{b.category}</p>
                    <ConfirmDelete action={deleteBudget.bind(null, b.id)} label="Quitar" prompt="¿Quitar límite?" done="Quitado" />
                  </div>
                  <div className="flex items-end justify-between gap-2">
                    <p className="text-2xl font-semibold tabular-nums">{money(Number(b.spent))}</p>
                    <p className="pb-1 text-sm text-muted">de {money(Number(b.monthly_limit))}</p>
                  </div>
                  <div className="relative">
                    <Progress value={p} tone={tone} />
                    <span className="absolute -top-1 h-3.5 w-0.5 rounded bg-foreground/40" style={{ left: `${monthPct}%` }} title="Ritmo del mes" />
                  </div>
                  <p className="text-xs text-muted">
                    {realPct >= 100
                      ? `Te pasaste por ${money(Number(b.spent) - Number(b.monthly_limit))}`
                      : `Quedan ${money(Number(b.monthly_limit) - Number(b.spent))} · ${realPct}% usado`}
                  </p>
                </Card>
              </Reveal>
            );
          })}
          {!rows.length && <div className="sm:col-span-2"><EmptyState title="Sin presupuestos" hint="Pon un límite mensual a tus categorías." /></div>}
        </div>
        <Reveal className="hidden xl:block" i={4}>
          <Card>
            <CardHeader title="Agregar o cambiar límite" />
            {form}
            <p className="mt-3 text-xs text-muted">La rayita sobre cada barra marca cuánto del mes ha pasado.</p>
          </Card>
        </Reveal>
      </div>
      <MobileSheet title="Límite de presupuesto" label="Agregar presupuesto">
        {form}
      </MobileSheet>
    </div>
  );
}
