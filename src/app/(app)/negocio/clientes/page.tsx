import type { Metadata } from "next";
import Link from "next/link";
import { X } from "lucide-react";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cn, money, shortDate, todayISO } from "@/lib/utils";
import { invoiceState } from "@/lib/business";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/fields";
import { ResetForm } from "@/components/ui/reset-form";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { addClient } from "../actions";

export const metadata: Metadata = { title: "Clientes" };

type Client = {
  id: number; name: string; contact: string | null; email: string | null; city: string | null;
  billed: number; paid: number; owed: number; overdue: number; avg_days: number | null; n: number;
};

export default async function ClientesPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const u = await requireUser();
  const { c } = await searchParams;
  const today = todayISO();

  const clients = await query<Client>(
    `SELECT c.id, c.name, c.contact, c.email, c.city,
            COALESCE(SUM(CASE WHEN i.status <> 'void' THEN i.amount END),0) AS billed,
            COALESCE(SUM(CASE WHEN i.status = 'paid' THEN i.amount END),0) AS paid,
            COALESCE(SUM(CASE WHEN i.status = 'sent' THEN i.amount END),0) AS owed,
            COALESCE(SUM(CASE WHEN i.status = 'sent' AND i.due_at < CURDATE() THEN i.amount END),0) AS overdue,
            AVG(CASE WHEN i.status = 'paid' THEN DATEDIFF(i.paid_at, i.issued_at) END) AS avg_days,
            COUNT(i.id) AS n
     FROM clients c LEFT JOIN invoices i ON i.client_id = c.id
     WHERE c.user_id = ? GROUP BY c.id ORDER BY billed DESC, c.name`,
    [u.uid],
  );
  const selected = clients.find((x) => String(x.id) === c);
  const invoices = selected
    ? await query<{ id: number; number: string; title: string; amount: number; status: string; due_at: string; issued_at: string }>(
        "SELECT id, number, title, amount, status, due_at, issued_at FROM invoices WHERE user_id = ? AND client_id = ? ORDER BY issued_at DESC LIMIT 20",
        [u.uid, selected.id],
      )
    : [];

  const owedTotal = clients.reduce((s, x) => s + Number(x.owed), 0);
  const avgAll = clients.filter((x) => x.avg_days != null);
  const avgDays = avgAll.length ? Math.round(avgAll.reduce((s, x) => s + Number(x.avg_days), 0) / avgAll.length) : null;

  return (
    <div className="space-y-6">
      <PageHeader title="Clientes" description="Quién trabaja contigo, cuánto te ha pagado y qué tan rápido." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Reveal i={1}><Stat label="Clientes" value={clients.length} /></Reveal>
        <Reveal i={2}><Stat label="Te deben" value={money(owedTotal)} tone="warning" /></Reveal>
        <Reveal i={3}><Stat label="Pagan en promedio" value={avgDays != null ? `${avgDays} días` : "—"} /></Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Reveal i={4} className="xl:col-span-2">
          <Card className="p-0">
            {clients.length ? (
              <div className="divide-y">
                {clients.map((x) => (
                  <Link
                    key={x.id}
                    href={x.id === selected?.id ? "/negocio/clientes" : `/negocio/clientes?c=${x.id}`}
                    scroll={false}
                    className={cn("flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface-2", x.id === selected?.id && "bg-accent-soft")}
                  >
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-2 text-sm font-semibold">{x.name.slice(0, 1)}</div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{x.name}</p>
                      <p className="truncate text-xs text-muted">{[x.contact, x.city].filter(Boolean).join(" · ") || "—"}</p>
                    </div>
                    {Number(x.overdue) > 0 && <Badge tone="danger">Vencido {money(Number(x.overdue), { compact: true })}</Badge>}
                    <p className="hidden w-28 text-right text-sm tabular-nums text-muted sm:block">{money(Number(x.billed), { compact: true })}</p>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="p-5"><EmptyState title="Aún no tienes clientes" /></div>
            )}
          </Card>
        </Reveal>

        <Reveal i={5}>
          {selected ? (
            <Card className="space-y-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xl font-semibold">{selected.name}</p>
                  <p className="text-sm text-muted">{[selected.contact, selected.city].filter(Boolean).join(" · ")}</p>
                  {selected.email && <a href={`mailto:${selected.email}`} className="text-sm text-accent-strong hover:underline">{selected.email}</a>}
                </div>
                <Link href="/negocio/clientes" scroll={false} aria-label="Cerrar" className="rounded-lg p-1 text-muted hover:bg-surface-2">
                  <X className="h-4 w-4" />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-surface-2 p-3"><p className="text-muted">Facturado</p><p className="font-semibold tabular-nums">{money(Number(selected.billed))}</p></div>
                <div className="rounded-xl bg-surface-2 p-3"><p className="text-muted">Pagado</p><p className="font-semibold tabular-nums">{money(Number(selected.paid))}</p></div>
                <div className="rounded-xl bg-surface-2 p-3"><p className="text-muted">Pendiente</p><p className="font-semibold tabular-nums">{money(Number(selected.owed))}</p></div>
                <div className="rounded-xl bg-surface-2 p-3"><p className="text-muted">Paga en</p><p className="font-semibold tabular-nums">{selected.avg_days != null ? `${Math.round(Number(selected.avg_days))} días` : "—"}</p></div>
              </div>
              <div>
                <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">Facturas · {selected.n}</p>
                <ul className="-mx-2 divide-y">
                  {invoices.map((inv) => {
                    const st = invoiceState(inv.status, inv.due_at, today);
                    return (
                      <li key={inv.id}>
                        <Link href={`/negocio/facturas/${inv.id}`} className="flex items-center gap-2 px-2 py-2 text-sm hover:bg-surface-2">
                          <span className="min-w-0 flex-1 truncate">{inv.number} · {inv.title}</span>
                          <span className="text-xs text-muted">{shortDate(inv.issued_at)}</span>
                          <Badge tone={st.tone}>{st.label}</Badge>
                          <span className="w-20 text-right tabular-nums">{money(Number(inv.amount), { compact: true })}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <Link href="/negocio/facturas?nueva=1" className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-accent text-sm font-medium text-accent-foreground hover:brightness-110">
                Nueva factura
              </Link>
            </Card>
          ) : (
            <Card>
              <CardHeader title="Nuevo cliente" />
              <ResetForm action={addClient} className="space-y-3">
                <Input name="name" required maxLength={160} placeholder="Empresa o nombre" />
                <Input name="contact" maxLength={120} placeholder="Persona de contacto" />
                <Input name="email" type="email" maxLength={190} placeholder="Correo" />
                <Input name="city" maxLength={80} placeholder="Ciudad" />
                <Button type="submit" className="w-full">Agregar cliente</Button>
              </ResetForm>
            </Card>
          )}
        </Reveal>
      </div>
    </div>
  );
}
