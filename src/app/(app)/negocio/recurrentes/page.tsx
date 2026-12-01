import type { Metadata } from "next";
import { Pause, Play, Zap } from "lucide-react";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cn, money, shortDate, todayISO } from "@/lib/utils";
import { FREQUENCIES, type Frequency } from "@/lib/business";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState, Select } from "@/components/ui/fields";
import { ActionButton } from "@/components/ui/action-button";
import { ResetForm } from "@/components/ui/reset-form";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { ComboField, DateField, MoneyField, NumberInputField, SelectField } from "@/components/ui/arc-fields";
import { MobileSheet } from "@/components/ui/mobile-sheet";

import { addRecurring, runRecurring, toggleRecurring } from "../actions";

export const metadata: Metadata = { title: "Recurrentes" };

const MONTHLY_FACTOR: Record<Frequency, number> = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 };

export default async function RecurrentesPage() {
  const u = await requireUser();
  const today = todayISO();
  const [rows, clients] = await Promise.all([
    query<{ id: number; title: string; amount: number; frequency: Frequency; next_date: string; active: number; client: string }>(
      `SELECT r.id, r.title, r.amount, r.frequency, r.next_date, r.active, c.name AS client
       FROM recurring_invoices r JOIN clients c ON c.id = r.client_id WHERE r.user_id = ? ORDER BY r.active DESC, r.next_date`,
      [u.uid],
    ),
    query<{ id: number; name: string }>("SELECT id, name FROM clients WHERE user_id = ? ORDER BY name", [u.uid]),
  ]);
  const active = rows.filter((r) => r.active);
  const mrr = active.reduce((s, r) => s + Number(r.amount) * MONTHLY_FACTOR[r.frequency], 0);
  const due = active.filter((r) => String(r.next_date).slice(0, 10) <= today);

  const form = (
    <ResetForm action={addRecurring} success="Recurrente creada" className="space-y-4">
      <ComboField name="client_id" label="Cliente" options={clients.map((c) => ({ value: String(c.id), label: c.name }))} />
      <Input name="title" required maxLength={200} placeholder="Ej. Iguala de redes sociales" aria-label="Concepto" />
      <MoneyField name="amount" label="Monto por periodo" quickAdd={[5000, 10000, 25000]} />
      <SelectField name="frequency" label="Frecuencia" defaultValue="monthly" options={Object.entries(FREQUENCIES).map(([k, v]) => ({ value: k, label: v.label }))} />
      <DateField name="next_date" label="Primera factura" defaultValue={today} />
      <Button type="submit" className="w-full">Crear</Button>
    </ResetForm>
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Recurrentes" description="Igualas y servicios que se facturan solos cada periodo." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Reveal i={1}><Stat label="Ingreso mensual recurrente" value={money(mrr)} tone="accent" /></Reveal>
        <Reveal i={2}><Stat label="Activas" value={active.length} sub={`${rows.length - active.length} en pausa`} /></Reveal>
        <Reveal i={3}><Stat label="Toca facturar" value={due.length} sub="hoy o atrasadas" tone={due.length ? "warning" : "default"} /></Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Reveal i={4} className="xl:col-span-2">
          <Card className="p-0">
            {rows.length ? (
              <div className="divide-y">
                {rows.map((r) => {
                  const isDue = r.active && String(r.next_date).slice(0, 10) <= today;
                  return (
                    <div key={r.id} className={cn("flex flex-wrap items-center gap-3 px-5 py-3.5", !r.active && "opacity-55")}>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{r.title}</p>
                        <p className="truncate text-xs text-muted">{r.client}</p>
                      </div>
                      <Badge>{FREQUENCIES[r.frequency].label}</Badge>
                      <p className={cn("w-24 text-xs", isDue ? "font-medium text-warning" : "text-muted")}>
                        {r.active ? `Próxima ${shortDate(r.next_date)}` : "En pausa"}
                      </p>
                      <p className="w-24 text-right text-sm font-semibold tabular-nums">{money(Number(r.amount))}</p>
                      <div className="flex gap-1">
                        {r.active ? (
                          <ActionButton size="sm" variant={isDue ? "primary" : "secondary"} action={runRecurring.bind(null, r.id)} title="Crear la factura ahora">
                            <Zap className="h-3.5 w-3.5" /> Facturar
                          </ActionButton>
                        ) : null}
                        <ActionButton size="sm" variant="ghost" action={toggleRecurring.bind(null, r.id)} aria-label={r.active ? "Pausar" : "Reanudar"}>
                          {r.active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        </ActionButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-5"><EmptyState title="Sin facturas recurrentes" hint="Crea la primera a la derecha." /></div>
            )}
          </Card>
        </Reveal>
        <Reveal className="hidden xl:block" i={5}>
          <Card>
            <CardHeader title="Nueva recurrente" />
            {clients.length ? (
              form
            ) : (
              <p className="text-sm text-muted">Primero agrega un cliente en Clientes.</p>
            )}
          </Card>
        </Reveal>
      </div>
      <MobileSheet title="Nueva recurrente" label="Nueva factura recurrente">
        {clients.length ? form : <p className="text-sm text-muted">Primero agrega un cliente en Clientes.</p>}
      </MobileSheet>
    </div>
  );
}
