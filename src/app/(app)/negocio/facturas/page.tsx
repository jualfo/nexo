import type { Metadata } from "next";
import Link from "next/link";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { money, shortDate, todayISO } from "@/lib/utils";
import { invoiceState } from "@/lib/business";
import { Card, Stat } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/fields";
import { LinkTabs, PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { NewInvoiceForm } from "./new-invoice-form";

export const metadata: Metadata = { title: "Facturas" };

type Row = { id: number; number: string; title: string; amount: number; status: string; issued_at: string; due_at: string; paid_at: string | null; client: string };

export default async function FacturasPage({ searchParams }: { searchParams: Promise<{ f?: string; nueva?: string }> }) {
  const u = await requireUser();
  const { f = "pendientes", nueva } = await searchParams;
  const today = todayISO();

  const [rows, clients] = await Promise.all([
    query<Row>(
      `SELECT i.id, i.number, i.title, i.amount, i.status, i.issued_at, i.due_at, i.paid_at, c.name AS client
       FROM invoices i JOIN clients c ON c.id = i.client_id WHERE i.user_id = ? ORDER BY i.issued_at DESC, i.id DESC LIMIT 300`,
      [u.uid],
    ),
    query<{ id: number; name: string }>("SELECT id, name FROM clients WHERE user_id = ? ORDER BY name", [u.uid]),
  ]);

  const withState = rows.map((r) => ({ ...r, state: invoiceState(r.status, r.due_at, today) }));
  const filters: Record<string, (s: string) => boolean> = {
    pendientes: (s) => s === "sent" || s === "overdue",
    vencidas: (s) => s === "overdue",
    pagadas: (s) => s === "paid",
    borradores: (s) => s === "draft",
    todas: () => true,
  };
  const active = filters[f] ? f : "pendientes";
  const shown = withState.filter((r) => filters[active](r.state.id));
  const total = (pred: (s: string) => boolean) => withState.filter((r) => pred(r.state.id)).reduce((s, r) => s + Number(r.amount), 0);
  const count = (key: string) => withState.filter((r) => filters[key](r.state.id)).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Facturas"
        description="Quién te debe, cuánto y desde cuándo."
        action={
          <Link href="/negocio/facturas?nueva=1" className="inline-flex h-10 items-center rounded-xl bg-accent px-4 text-sm font-medium text-accent-foreground hover:brightness-110">
            Nueva factura
          </Link>
        }
      />

      {nueva && (
        <Reveal>
          <Card>
            <p className="mb-4 text-lg font-semibold">Nueva factura</p>
            {clients.length ? <NewInvoiceForm clients={clients} /> : <p className="text-sm text-muted">Primero agrega un cliente en Clientes.</p>}
          </Card>
        </Reveal>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Reveal i={1}><Stat label="Pendiente" value={money(total(filters.pendientes))} sub={`${count("pendientes")} facturas`} tone="warning" /></Reveal>
        <Reveal i={2}><Stat label="Vencido" value={money(total(filters.vencidas))} sub={`${count("vencidas")} facturas`} tone={count("vencidas") ? "danger" : "default"} /></Reveal>
        <Reveal i={3}><Stat label="Borradores" value={money(total(filters.borradores))} sub={`${count("borradores")} sin enviar`} /></Reveal>
      </div>

      <Reveal i={4}>
        <LinkTabs
          active={active}
          tabs={Object.keys(filters).map((k) => ({ id: k, label: k[0].toUpperCase() + k.slice(1), href: `/negocio/facturas?f=${k}`, count: count(k) }))}
        />
      </Reveal>

      <Reveal i={5}>
        <Card className="p-0">
          {shown.length ? (
            <div className="divide-y">
              {shown.map((r) => (
                <Link key={r.id} href={`/negocio/facturas/${r.id}`} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface-2">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-2 text-sm font-semibold">{r.client.slice(0, 1)}</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{r.client}</p>
                    <p className="truncate text-xs text-muted">{r.number} · {r.title}</p>
                  </div>
                  <p className="hidden text-xs text-muted sm:block">
                    {r.state.id === "paid" && r.paid_at ? `Pagada ${shortDate(r.paid_at)}` : `Vence ${shortDate(r.due_at)}`}
                  </p>
                  <Badge tone={r.state.tone}>{r.state.label}</Badge>
                  <p className="w-28 text-right text-sm font-semibold tabular-nums">{money(Number(r.amount))}</p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="p-5"><EmptyState title="No hay facturas aquí" /></div>
          )}
        </Card>
      </Reveal>
    </div>
  );
}
