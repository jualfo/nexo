import type { Metadata } from "next";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { money, pct, shortDate, todayISO } from "@/lib/utils";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/fields";
import { ResetForm } from "@/components/ui/reset-form";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { ComboField, DateField, MoneyField, NumberInputField, SelectField } from "@/components/ui/arc-fields";
import { MobileSheet } from "@/components/ui/mobile-sheet";

import { addSavingsGoal } from "../actions";
import { GoalMoney } from "./goal-money";

export const metadata: Metadata = { title: "Ahorro" };

function monthsBetween(a: string, b: string) {
  const [ay, am] = a.split("-").map(Number);
  const [by, bm] = b.split("-").map(Number);
  return Math.max(1, (by - ay) * 12 + (bm - am));
}

export default async function AhorroPage() {
  const u = await requireUser();
  const today = todayISO();
  const goals = await query<{ id: number; name: string; target: number; saved: number; due_date: string | null }>(
    "SELECT id, name, target, saved, due_date FROM savings_goals WHERE user_id = ? ORDER BY saved >= target, due_date IS NULL, due_date",
    [u.uid],
  );
  const saved = goals.reduce((s, g) => s + Number(g.saved), 0);
  const target = goals.reduce((s, g) => s + Number(g.target), 0);
  const monthly = goals
    .filter((g) => g.due_date && Number(g.saved) < Number(g.target))
    .reduce((s, g) => s + (Number(g.target) - Number(g.saved)) / monthsBetween(today, String(g.due_date)), 0);

  const form = (
    <ResetForm action={addSavingsGoal} success="Meta creada" className="space-y-4">
      <Input name="name" required maxLength={120} placeholder="Ej. Fondo de emergencia" aria-label="Nombre" />
      <MoneyField name="target" label="¿Cuánto necesitas?" quickAdd={[10000, 50000, 100000]} />
      <DateField name="due_date" label="Fecha objetivo (opcional)" />
      <Button type="submit" className="w-full">Crear meta</Button>
    </ResetForm>
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Ahorro" description="Pon nombre a cada meta y llénala poco a poco." />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        <Reveal i={1}><Stat label="Ahorrado" value={money(saved)} tone="accent" sub={`${pct(saved, target)}% de todas las metas`} /></Reveal>
        <Reveal i={2}><Stat label="Falta" value={money(Math.max(0, target - saved))} /></Reveal>
        <Reveal i={3} className="col-span-2 xl:col-span-1"><Stat label="Para llegar a tiempo" value={`${money(monthly)}/mes`} sub="sumando las metas con fecha" /></Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="grid grid-cols-1 content-start gap-4 sm:grid-cols-2 xl:col-span-2">
          {goals.map((g, i) => {
            const p = pct(Number(g.saved), Number(g.target));
            const done = Number(g.saved) >= Number(g.target);
            const perMonth = g.due_date && !done ? (Number(g.target) - Number(g.saved)) / monthsBetween(today, String(g.due_date)) : 0;
            return (
              <Reveal key={g.id} i={i + 4}>
                <Card className="flex h-full gap-4">
                  <div className="relative w-14 shrink-0 overflow-hidden rounded-full border bg-surface-2" style={{ minHeight: 168 }}>
                    <div className="absolute inset-x-0 bottom-0 rounded-full bg-accent transition-[height] duration-700" style={{ height: `${Math.max(p, 4)}%` }} />
                    <span className="absolute inset-x-0 top-2 text-center text-[11px] font-semibold tabular-nums mix-blend-difference text-white">{p}%</span>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <p className="font-semibold leading-snug">{g.name}</p>
                    <p className="text-2xl font-semibold tabular-nums">{money(Number(g.saved))}</p>
                    <p className="text-sm text-muted">de {money(Number(g.target))}</p>
                    <p className="text-xs text-muted">
                      {done ? "¡Meta lograda!" : g.due_date ? `${money(perMonth)}/mes hasta ${shortDate(g.due_date, { month: "short", year: "numeric" })}` : "Sin fecha"}
                    </p>
                    <div className="mt-auto pt-2">
                      <GoalMoney id={g.id} />
                    </div>
                  </div>
                </Card>
              </Reveal>
            );
          })}
          {!goals.length && <div className="sm:col-span-2"><EmptyState title="Sin metas de ahorro" hint="Crea la primera: un viaje, un fondo de emergencia…" /></div>}
        </div>
        <Reveal className="hidden xl:block" i={3}>
          <Card>
            <CardHeader title="Nueva meta" />
            {form}
          </Card>
        </Reveal>
      </div>
      <MobileSheet title="Nueva meta de ahorro" label="Nueva meta de ahorro">
        {form}
      </MobileSheet>
    </div>
  );
}
