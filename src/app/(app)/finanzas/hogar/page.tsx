import type { Metadata } from "next";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { ArrowRight } from "lucide-react";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cn, money } from "@/lib/utils";
import { CATEGORY_COLORS, monthRange } from "@/lib/finance";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/fields";
import { ResetForm } from "@/components/ui/reset-form";
import { MonthNav } from "@/components/ui/month-nav";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { ComboField, DateField, MoneyField, NumberInputField, SelectField } from "@/components/ui/arc-fields";
import { MobileSheet } from "@/components/ui/mobile-sheet";

import { addMember, deleteMember } from "../actions";

export const metadata: Metadata = { title: "Hogar" };

export default async function HogarPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const u = await requireUser();
  const { m } = await searchParams;
  const r = monthRange(m);

  const [members, paid, sharedByCat] = await Promise.all([
    query<{ id: number; name: string; share: number }>("SELECT id, name, share FROM household_members WHERE user_id = ? ORDER BY id", [u.uid]),
    query<{ member_id: number; paid: number; n: number }>(
      "SELECT member_id, SUM(-amount) AS paid, COUNT(*) AS n FROM transactions WHERE user_id = ? AND shared = 1 AND amount < 0 AND member_id IS NOT NULL AND occurred_at BETWEEN ? AND ? GROUP BY member_id",
      [u.uid, r.start, r.end],
    ),
    query<{ category: string; spent: number }>(
      "SELECT category, SUM(-amount) AS spent FROM transactions WHERE user_id = ? AND shared = 1 AND amount < 0 AND occurred_at BETWEEN ? AND ? GROUP BY category ORDER BY spent DESC",
      [u.uid, r.start, r.end],
    ),
  ]);

  const paidMap = new Map(paid.map((p) => [p.member_id, Number(p.paid)]));
  const total = paid.reduce((s, p) => s + Number(p.paid), 0);
  const shareSum = members.reduce((s, x) => s + Number(x.share), 0) || 1;
  const balances = members.map((x) => {
    const fair = (total * Number(x.share)) / shareSum;
    const p = paidMap.get(x.id) ?? 0;
    return { ...x, paid: p, fair, balance: p - fair };
  });

  // Quién le paga a quién: emparejar deudores con acreedores.
  const creditors = balances.filter((b) => b.balance > 0.5).map((b) => ({ name: b.name, amt: b.balance })).sort((a, b) => b.amt - a.amt);
  const debtors = balances.filter((b) => b.balance < -0.5).map((b) => ({ name: b.name, amt: -b.balance })).sort((a, b) => b.amt - a.amt);
  const settle: { from: string; to: string; amount: number }[] = [];
  for (const d of debtors) {
    for (const c of creditors) {
      if (d.amt <= 0.5) break;
      if (c.amt <= 0.5) continue;
      const amount = Math.min(d.amt, c.amt);
      settle.push({ from: d.name, to: c.name, amount });
      d.amt -= amount;
      c.amt -= amount;
    }
  }

  const form = (
    <ResetForm action={addMember} success="Persona agregada" className="space-y-4">
      <Input name="name" required maxLength={80} placeholder="Nombre" aria-label="Nombre" />
      <NumberInputField name="share" label="Parte de los gastos" defaultValue={50} min={0} max={100} step={5} />
      <Button type="submit" className="w-full">Agregar</Button>
    </ResetForm>
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Hogar" description="Gastos compartidos de la casa y quién le debe a quién." action={<MonthNav base="/finanzas/hogar" {...r} />} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        <Reveal i={1}><Stat label="Gasto compartido" value={money(total)} tone="accent" /></Reveal>
        <Reveal i={2}><Stat label="Personas" value={members.length} /></Reveal>
        <Reveal i={3} className="col-span-2 xl:col-span-1"><Stat label="Pagos para quedar a mano" value={settle.length} sub={settle.length ? "ver abajo" : "todo cuadrado"} /></Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Reveal i={4}>
            <Card>
              <CardHeader title="Balance del mes" hint="Lo que pagó cada uno contra lo que le tocaba según su parte" />
              {balances.length ? (
                <ul className="divide-y">
                  {balances.map((b) => (
                    <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft font-semibold text-accent-strong">{b.name.slice(0, 1)}</div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{b.name}</p>
                        <p className="text-xs text-muted">Parte {Math.round((Number(b.share) / shareSum) * 100)}% · pagó {money(b.paid)} · le tocaba {money(b.fair)}</p>
                      </div>
                      <p className={cn("text-sm font-semibold tabular-nums", b.balance > 0.5 ? "text-accent-strong" : b.balance < -0.5 ? "text-warning" : "text-muted")}>
                        {b.balance > 0.5 ? `Le deben ${money(b.balance)}` : b.balance < -0.5 ? `Debe ${money(-b.balance)}` : "A mano"}
                      </p>
                      <ConfirmDelete action={deleteMember.bind(null, b.id)} label="Quitar" prompt={`¿Quitar a ${b.name}?`} done="Quitado" />
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="Agrega a las personas de la casa" hint="Luego marca los gastos como compartidos al registrarlos." />
              )}
            </Card>
          </Reveal>

          {settle.length > 0 && (
            <Reveal i={5}>
              <Card className="border-transparent bg-accent-soft">
                <CardHeader title="Para quedar a mano" />
                <ul className="space-y-2">
                  {settle.map((s, i) => (
                    <li key={i} className="flex flex-wrap items-center gap-2 text-[15px]">
                      <span className="font-medium">{s.from}</span>
                      <ArrowRight className="h-4 w-4 text-accent-strong" />
                      <span className="font-medium">{s.to}</span>
                      <span className="ml-auto font-semibold tabular-nums">{money(s.amount)}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </Reveal>
          )}

          <Reveal i={6}>
            <Card>
              <CardHeader title="En qué se fue lo compartido" />
              <ul className="space-y-2">
                {sharedByCat.map((c) => (
                  <li key={c.category} className="flex items-center gap-3 text-sm">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_COLORS[c.category] ?? "var(--muted)" }} />
                    <span className="flex-1">{c.category}</span>
                    <span className="tabular-nums">{money(Number(c.spent))}</span>
                  </li>
                ))}
                {!sharedByCat.length && <p className="text-sm text-muted">No hay gastos compartidos este mes.</p>}
              </ul>
            </Card>
          </Reveal>
        </div>

        <Reveal className="hidden xl:block" i={4}>
          <Card>
            <CardHeader title="Agregar persona" />
            {form}
            <p className="mt-3 text-xs text-muted">Si dos personas tienen 50 y 50, cada una paga la mitad. Con 60 y 40, se reparte así.</p>
          </Card>
        </Reveal>
      </div>
      <MobileSheet title="Agregar persona" label="Agregar persona">
        {form}
      </MobileSheet>
    </div>
  );
}
