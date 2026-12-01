import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, FileCheck2 } from "lucide-react";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { money, pct, shortDate } from "@/lib/utils";
import { ESTIMATE_STATUS, type EstimateStatus } from "@/lib/business";
import { Card, Stat } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/fields";
import { ActionButton } from "@/components/ui/action-button";
import { ResetForm } from "@/components/ui/reset-form";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { ComboField, DateField, MoneyField, NumberInputField, SelectField } from "@/components/ui/arc-fields";
import { MobileSheet } from "@/components/ui/mobile-sheet";

import { addEstimate, estimateToInvoice, moveEstimate } from "../actions";

export const metadata: Metadata = { title: "Cotizaciones" };

const ORDER: EstimateStatus[] = ["draft", "sent", "accepted", "declined"];

export default async function CotizacionesPage() {
  const u = await requireUser();
  const [estimates, clients] = await Promise.all([
    query<{ id: number; number: string; title: string; amount: number; status: EstimateStatus; created_at: string; client: string }>(
      `SELECT e.id, e.number, e.title, e.amount, e.status, e.created_at, c.name AS client
       FROM estimates e JOIN clients c ON c.id = e.client_id WHERE e.user_id = ? ORDER BY e.created_at DESC, e.id DESC`,
      [u.uid],
    ),
    query<{ id: number; name: string }>("SELECT id, name FROM clients WHERE user_id = ? ORDER BY name", [u.uid]),
  ]);

  const col = (s: EstimateStatus) => estimates.filter((e) => e.status === s);
  const sum = (s: EstimateStatus) => col(s).reduce((t, e) => t + Number(e.amount), 0);
  const accepted = col("accepted").length;
  const decided = accepted + col("declined").length;

  const form = (
    <ResetForm action={addEstimate} success="Cotización creada" className="space-y-4">
      <ComboField name="client_id" label="Cliente" options={clients.map((c) => ({ value: String(c.id), label: c.name }))} />
      <Input name="title" placeholder="Ej. Fotos de catálogo" required maxLength={200} aria-label="Concepto" />
      <MoneyField name="amount" label="Monto" quickAdd={[5000, 10000, 25000]} />
      <Button type="submit" className="w-full">Crear borrador</Button>
    </ResetForm>
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Cotizaciones" description="Del borrador al sí del cliente, y de ahí a la factura." />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Reveal i={1}><Stat label="Con el cliente" value={money(sum("sent"))} sub={`${col("sent").length} enviadas`} tone="warning" /></Reveal>
        <Reveal i={2}><Stat label="Listo para facturar" value={money(sum("accepted"))} sub={`${accepted} aceptadas`} tone="accent" /></Reveal>
        <Reveal i={3}><Stat label="En borrador" value={money(sum("draft"))} sub={`${col("draft").length} cotizaciones`} /></Reveal>
        <Reveal i={4}><Stat label="Tasa de aceptación" value={`${pct(accepted, decided)}%`} sub={`${accepted} de ${decided} decididas`} /></Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1fr_1fr_1fr_300px]">
        {ORDER.map((s, ci) => (
          <Reveal key={s} i={ci + 5}>
            <div className="flex h-full flex-col gap-3 rounded-[var(--radius-card)] bg-surface-2 p-3 ring-1 ring-inset ring-border">
              <div className="flex items-center justify-between px-1">
                <Badge tone={ESTIMATE_STATUS[s].tone}>{ESTIMATE_STATUS[s].label}</Badge>
                <span className="text-xs tabular-nums text-muted">{money(sum(s), { compact: true })}</span>
              </div>
              {col(s).map((e) => {
                const i = ORDER.indexOf(s);
                return (
                  <Card key={e.id} className="space-y-2 p-4">
                    <p className="text-xs text-muted">{e.number} · {shortDate(e.created_at)}</p>
                    <p className="font-medium leading-snug">{e.title}</p>
                    <p className="text-sm text-muted">{e.client}</p>
                    <p className="text-lg font-semibold tabular-nums">{money(Number(e.amount))}</p>
                    <div className="flex items-center gap-1.5 pt-1">
                      {i > 0 && (
                        <ActionButton variant="ghost" size="sm" aria-label="Mover atrás" action={moveEstimate.bind(null, e.id, ORDER[i - 1])}>
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </ActionButton>
                      )}
                      {s === "accepted" ? (
                        <ActionButton size="sm" className="ml-auto" action={estimateToInvoice.bind(null, e.id)}>
                          <FileCheck2 className="h-3.5 w-3.5" /> Facturar
                        </ActionButton>
                      ) : (
                        i < ORDER.length - 2 && (
                          <ActionButton variant="secondary" size="sm" className="ml-auto" action={moveEstimate.bind(null, e.id, ORDER[i + 1])}>
                            {ESTIMATE_STATUS[ORDER[i + 1]].label} <ArrowRight className="h-3.5 w-3.5" />
                          </ActionButton>
                        )
                      )}
                      {s === "sent" && (
                        <ActionButton variant="ghost" size="sm" action={moveEstimate.bind(null, e.id, "declined")}>
                          Rechazada
                        </ActionButton>
                      )}
                    </div>
                  </Card>
                );
              })}
              {!col(s).length && <p className="px-1 py-4 text-center text-xs text-muted">Vacío</p>}
            </div>
          </Reveal>
        ))}

        <Reveal className="hidden xl:block" i={9}>
          <Card>
            <p className="mb-3 font-semibold">Nueva cotización</p>
            {clients.length ? (
              form
            ) : (
              <p className="text-sm text-muted">Primero agrega un cliente en Clientes.</p>
            )}
          </Card>
        </Reveal>
      </div>
      <MobileSheet title="Nueva cotización" label="Nueva cotización">
        {clients.length ? form : <p className="text-sm text-muted">Primero agrega un cliente en Clientes.</p>}
      </MobileSheet>
    </div>
  );
}
