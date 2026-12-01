import type { Metadata } from "next";
import { Check, X } from "lucide-react";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { money, shortDate } from "@/lib/utils";
import { APPROVAL_KINDS, type ApprovalKind } from "@/lib/business";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState, Select } from "@/components/ui/fields";
import { ActionButton } from "@/components/ui/action-button";
import { ResetForm } from "@/components/ui/reset-form";
import { LinkTabs, PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { ComboField, DateField, MoneyField, NumberInputField, SelectField } from "@/components/ui/arc-fields";
import { MobileSheet } from "@/components/ui/mobile-sheet";

import { addApproval, decideApproval } from "../actions";

export const metadata: Metadata = { title: "Aprobaciones" };

type Row = { id: number; kind: ApprovalKind; title: string; amount: number; requested_by: string | null; status: string; created_at: string; decided_at: string | null };

export default async function AprobacionesPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const u = await requireUser();
  const { tab } = await searchParams;
  const decided = tab === "decididas";
  const rows = await query<Row>(
    "SELECT id, kind, title, amount, requested_by, status, created_at, decided_at FROM approvals WHERE user_id = ? ORDER BY created_at DESC LIMIT 200",
    [u.uid],
  );
  const pending = rows.filter((r) => r.status === "pending");
  const done = rows.filter((r) => r.status !== "pending");
  const shown = decided ? done : pending;
  const oldest = pending.at(-1);

  const form = (
    <ResetForm action={addApproval} success="Enviada a aprobación" className="space-y-4">
      <SelectField name="kind" label="Tipo" defaultValue="expense" options={Object.entries(APPROVAL_KINDS).map(([k, v]) => ({ value: k, label: v }))} />
      <Input name="title" required maxLength={200} placeholder="Ej. Alquiler de lente 85mm" aria-label="Concepto" />
      <MoneyField name="amount" label="Monto" />
      <Input name="requested_by" maxLength={120} placeholder="¿Quién lo pide? (opcional)" aria-label="Quién lo pide" />
      <Button type="submit" className="w-full">Enviar a aprobación</Button>
    </ResetForm>
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Aprobaciones" description="Reembolsos, gastos, descuentos y castigos que esperan tu firma." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Reveal i={1}><Stat label="Esperando" value={pending.length} tone={pending.length ? "warning" : "default"} /></Reveal>
        <Reveal i={2}><Stat label="Monto en espera" value={money(pending.reduce((s, r) => s + Number(r.amount), 0))} /></Reveal>
        <Reveal i={3}><Stat label="Más antigua" value={oldest ? shortDate(oldest.created_at) : "—"} sub={oldest?.title} /></Reveal>
      </div>

      <Reveal i={4}>
        <LinkTabs
          active={decided ? "decididas" : "pendientes"}
          tabs={[
            { id: "pendientes", label: "Pendientes", href: "/negocio/aprobaciones", count: pending.length },
            { id: "decididas", label: "Decididas", href: "/negocio/aprobaciones?tab=decididas", count: done.length },
          ]}
        />
      </Reveal>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="grid grid-cols-1 content-start gap-4 sm:grid-cols-2 xl:col-span-2">
          {shown.map((r, i) => (
            <Reveal key={r.id} i={i + 5}>
              <Card className="flex h-full flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Badge>{APPROVAL_KINDS[r.kind]}</Badge>
                  <span className="text-xs text-muted">{shortDate(r.created_at)}</span>
                </div>
                <p className="text-2xl font-semibold tabular-nums">{money(Number(r.amount))}</p>
                <p className="text-sm">{r.title}</p>
                {r.requested_by && <p className="text-xs text-muted">Pedido por {r.requested_by}</p>}
                <div className="mt-auto flex gap-2 border-t pt-3">
                  {r.status === "pending" ? (
                    <>
                      <ActionButton size="sm" variant="secondary" className="flex-1" action={decideApproval.bind(null, r.id, "rejected")}>
                        <X className="h-3.5 w-3.5" /> Rechazar
                      </ActionButton>
                      <ActionButton size="sm" className="flex-1" action={decideApproval.bind(null, r.id, "approved")}>
                        <Check className="h-3.5 w-3.5" /> Aprobar
                      </ActionButton>
                    </>
                  ) : (
                    <Badge tone={r.status === "approved" ? "accent" : "danger"}>
                      {r.status === "approved" ? "Aprobada" : "Rechazada"}
                      {r.decided_at ? ` · ${shortDate(r.decided_at)}` : ""}
                    </Badge>
                  )}
                </div>
              </Card>
            </Reveal>
          ))}
          {!shown.length && (
            <div className="sm:col-span-2">
              <EmptyState title={decided ? "Nada decidido todavía" : "Todo al día"} hint={decided ? undefined : "No hay solicitudes esperando."} />
            </div>
          )}
        </div>
        <Reveal className="hidden xl:block" i={4}>
          <Card>
            <CardHeader title="Nueva solicitud" />
            {form}
          </Card>
        </Reveal>
      </div>
      <MobileSheet title="Nueva solicitud" label="Nueva solicitud de aprobación">
        {form}
      </MobileSheet>
    </div>
  );
}
