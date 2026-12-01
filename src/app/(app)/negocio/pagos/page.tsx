import type { Metadata } from "next";
import Link from "next/link";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { money, shortDate, todayISO } from "@/lib/utils";
import { PAYMENT_METHODS } from "@/lib/business";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState, Select } from "@/components/ui/fields";
import { ResetForm } from "@/components/ui/reset-form";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { ComboField, DateField, MoneyField, NumberInputField, SelectField } from "@/components/ui/arc-fields";
import { MobileSheet } from "@/components/ui/mobile-sheet";

import { addPayment } from "../actions";

export const metadata: Metadata = { title: "Pagos" };

export default async function PagosPage() {
  const u = await requireUser();
  const [rows, totals, clients] = await Promise.all([
    query<{ kind: string; ref_id: number | null; description: string; client: string | null; amount: number; method: string; received_at: string }>(
      `SELECT 'invoice' AS kind, i.id AS ref_id, CONCAT(i.number, ' · ', i.title) AS description, c.name AS client, i.amount, 'Factura' AS method, i.paid_at AS received_at
         FROM invoices i JOIN clients c ON c.id = i.client_id WHERE i.user_id = ? AND i.status = 'paid'
       UNION ALL
       SELECT 'manual', NULL, p.description, c.name, p.amount, p.method, p.received_at
         FROM payments p LEFT JOIN clients c ON c.id = p.client_id WHERE p.user_id = ?
       ORDER BY received_at DESC LIMIT 100`,
      [u.uid, u.uid],
    ),
    query<{ month: number; prev: number; year: number }>(
      `SELECT
         SUM(CASE WHEN d >= DATE_FORMAT(CURDATE(), '%Y-%m-01') THEN amount ELSE 0 END) AS month,
         SUM(CASE WHEN d >= DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 1 MONTH), '%Y-%m-01') AND d < DATE_FORMAT(CURDATE(), '%Y-%m-01') THEN amount ELSE 0 END) AS prev,
         SUM(CASE WHEN YEAR(d) = YEAR(CURDATE()) THEN amount ELSE 0 END) AS year
       FROM (
         SELECT paid_at AS d, amount FROM invoices WHERE user_id = ? AND status = 'paid'
         UNION ALL SELECT received_at, amount FROM payments WHERE user_id = ?
       ) t`,
      [u.uid, u.uid],
    ),
    query<{ id: number; name: string }>("SELECT id, name FROM clients WHERE user_id = ? ORDER BY name", [u.uid]),
  ]);
  const t = totals[0] ?? { month: 0, prev: 0, year: 0 };
  const diff = Number(t.prev) ? Math.round(((Number(t.month) - Number(t.prev)) / Number(t.prev)) * 100) : null;

  const form = (
    <ResetForm action={addPayment} success="Cobro registrado" className="space-y-4">
      <Input name="description" required maxLength={200} placeholder="Concepto" aria-label="Concepto" />
      <MoneyField name="amount" label="Monto" />
      <ComboField name="client_id" label="Cliente (opcional)" options={clients.map((c) => ({ value: String(c.id), label: c.name }))} />
      <SelectField name="method" label="Método" defaultValue="Transferencia" options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))} />
      <DateField name="received_at" label="Fecha" defaultValue={todayISO()} />
      <Button type="submit" className="w-full">Registrar</Button>
    </ResetForm>
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Pagos" description="Todo lo que ya entró: facturas cobradas y cobros sueltos." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Reveal i={1}><Stat label="Este mes" value={money(Number(t.month))} tone="accent" sub={diff == null ? undefined : `${diff >= 0 ? "+" : ""}${diff}% vs. mes anterior`} /></Reveal>
        <Reveal i={2}><Stat label="Mes anterior" value={money(Number(t.prev))} /></Reveal>
        <Reveal i={3}><Stat label="En el año" value={money(Number(t.year))} /></Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Reveal i={4} className="xl:col-span-2">
          <Card className="p-0">
            {rows.length ? (
              <div className="divide-y">
                {rows.map((r, i) => {
                  const inner = (
                    <>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{r.client ?? r.description}</p>
                        <p className="truncate text-xs text-muted">{r.client ? r.description : "Cobro sin cliente"}</p>
                      </div>
                      <Badge>{r.method}</Badge>
                      <p className="hidden w-20 text-right text-xs text-muted sm:block">{r.received_at ? shortDate(r.received_at) : ""}</p>
                      <p className="w-28 text-right text-sm font-semibold tabular-nums text-accent-strong">+{money(Number(r.amount))}</p>
                    </>
                  );
                  return r.kind === "invoice" ? (
                    <Link key={i} href={`/negocio/facturas/${r.ref_id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-surface-2">{inner}</Link>
                  ) : (
                    <div key={i} className="flex items-center gap-4 px-5 py-3.5">{inner}</div>
                  );
                })}
              </div>
            ) : (
              <div className="p-5"><EmptyState title="Aún no hay pagos" hint="Marca una factura como pagada o registra un cobro." /></div>
            )}
          </Card>
        </Reveal>
        <Reveal className="hidden xl:block" i={5}>
          <Card>
            <CardHeader title="Registrar cobro" hint="Para pagos que no vienen de una factura." />
            {form}
          </Card>
        </Reveal>
      </div>
      <MobileSheet title="Registrar cobro" label="Registrar cobro">
        {form}
      </MobileSheet>
    </div>
  );
}
