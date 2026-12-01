import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Ban, CheckCircle2, Printer, Send, Undo2 } from "lucide-react";
import { one, query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cn, money, shortDate, todayISO } from "@/lib/utils";
import { invoiceState } from "@/lib/business";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ActionButton } from "@/components/ui/action-button";
import { Reveal } from "@/components/ui/reveal";
import { PrintButton } from "./print-button";
import { setInvoiceStatus } from "../../actions";

export const metadata: Metadata = { title: "Factura" };

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser();
  const { id } = await params;
  const inv = await one<{
    id: number; number: string; title: string; amount: number; status: string; issued_at: string; due_at: string; paid_at: string | null;
    client: string; contact: string | null; email: string | null; city: string | null;
  }>(
    `SELECT i.id, i.number, i.title, i.amount, i.status, i.issued_at, i.due_at, i.paid_at, c.name AS client, c.contact, c.email, c.city
     FROM invoices i JOIN clients c ON c.id = i.client_id WHERE i.id = ? AND i.user_id = ?`,
    [Number(id) || 0, u.uid],
  );
  if (!inv) notFound();

  let items = await query<{ id: number; description: string; qty: number; unit_price: number }>(
    "SELECT id, description, qty, unit_price FROM invoice_items WHERE invoice_id = ? ORDER BY id",
    [inv.id],
  );
  if (!items.length) items = [{ id: 0, description: inv.title, qty: 1, unit_price: Number(inv.amount) }];

  const state = invoiceState(inv.status, inv.due_at, todayISO());
  const steps = [
    { label: "Borrador", date: inv.issued_at, done: true, warn: false },
    { label: "Enviada", date: inv.status !== "draft" ? inv.issued_at : null, done: inv.status !== "draft", warn: false },
    { label: state.id === "overdue" ? "Vencida" : "Vence", date: inv.due_at, done: state.id === "overdue" || inv.status === "paid", warn: state.id === "overdue" },
    { label: "Pagada", date: inv.paid_at, done: inv.status === "paid", warn: false },
  ] as { label: string; date: string | null; done: boolean; warn: boolean }[];
  const set = (s: "sent" | "paid" | "void" | "draft") => setInvoiceStatus.bind(null, inv.id, s);

  return (
    <div className="space-y-6">
      <Reveal className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/negocio/facturas" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Facturas
        </Link>
        <div className="flex flex-wrap gap-2">
          {inv.status === "draft" && (
            <ActionButton action={set("sent")}><Send className="h-4 w-4" /> Marcar enviada</ActionButton>
          )}
          {(inv.status === "sent" || inv.status === "draft") && (
            <ActionButton action={set("paid")}><CheckCircle2 className="h-4 w-4" /> Marcar pagada</ActionButton>
          )}
          {inv.status === "paid" && (
            <ActionButton variant="secondary" action={set("sent")}><Undo2 className="h-4 w-4" /> Deshacer pago</ActionButton>
          )}
          {inv.status !== "void" && inv.status !== "paid" && (
            <ActionButton variant="ghost" action={set("void")}><Ban className="h-4 w-4" /> Anular</ActionButton>
          )}
          <PrintButton><Printer className="h-4 w-4" /> Imprimir / PDF</PrintButton>
        </div>
      </Reveal>

      <Reveal i={1}>
        <Card className="relative mx-auto max-w-3xl overflow-hidden p-5 sm:p-10 print:border-0 print:shadow-none">
          {inv.status === "paid" && (
            <div className="pointer-events-none absolute right-4 top-20 -rotate-12 rounded-xl border-4 border-accent px-3 py-1 text-xl sm:right-8 sm:top-24 sm:px-4 sm:text-3xl font-black uppercase tracking-widest text-accent opacity-80">
              Pagada
            </div>
          )}
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-sm text-muted">Factura</p>
              <p className="text-3xl font-semibold tracking-tight">{inv.number}</p>
              <p className="mt-1 text-muted">{inv.title}</p>
            </div>
            <Badge tone={state.tone} className="text-sm">{state.label}</Badge>
          </div>

          <ol className="my-8 grid grid-cols-4 print:hidden">
            {steps.map((s, i) => (
              <li key={s.label} className="relative flex flex-col items-center gap-1.5 text-center">
                {i > 0 && <span className={cn("absolute right-1/2 top-2 h-0.5 w-full", s.done ? (s.warn ? "bg-danger" : "bg-accent") : "bg-border")} />}
                <span className={cn("relative h-4 w-4 rounded-full border-2", s.done ? (s.warn ? "border-danger bg-danger" : "border-accent bg-accent") : "border-border bg-surface")} />
                <span className="text-[11px] font-medium sm:text-xs">{s.label}</span>
                <span className="text-[11px] text-muted">{s.date ? shortDate(s.date) : "—"}</span>
              </li>
            ))}
          </ol>

          <div className="grid gap-6 border-y py-6 sm:grid-cols-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted">Para</p>
              <p className="mt-1 font-medium">{inv.client}</p>
              {inv.contact && <p className="text-sm text-muted">{inv.contact}</p>}
              {inv.email && <p className="text-sm text-muted">{inv.email}</p>}
              {inv.city && <p className="text-sm text-muted">{inv.city}</p>}
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted">Emitida</p>
              <p className="mt-1">{shortDate(inv.issued_at, { day: "numeric", month: "long", year: "numeric" })}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted">Vence</p>
              <p className={cn("mt-1", state.id === "overdue" && "font-medium text-danger")}>
                {shortDate(inv.due_at, { day: "numeric", month: "long", year: "numeric" })}
              </p>
            </div>
          </div>

          <div className="-mx-5 mt-6 overflow-x-auto px-5 sm:mx-0 sm:px-0"><table className="w-full min-w-[460px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-muted">
                <th className="pb-2 font-medium">Descripción</th>
                <th className="pb-2 text-right font-medium">Cant.</th>
                <th className="pb-2 text-right font-medium">Precio</th>
                <th className="pb-2 text-right font-medium">Importe</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((it) => (
                <tr key={it.id}>
                  <td className="py-3">{it.description}</td>
                  <td className="py-3 text-right tabular-nums">{Number(it.qty)}</td>
                  <td className="py-3 text-right tabular-nums">{money(Number(it.unit_price), { decimals: true })}</td>
                  <td className="py-3 text-right tabular-nums">{money(Number(it.qty) * Number(it.unit_price), { decimals: true })}</td>
                </tr>
              ))}
            </tbody>
          </table></div>

          <div className="mt-6 flex justify-end">
            <div className="w-64 space-y-2 text-sm">
              <div className="flex justify-between border-t pt-3 text-lg font-semibold">
                <span>Total</span>
                <span className="tabular-nums">{money(Number(inv.amount), { decimals: true })}</span>
              </div>
            </div>
          </div>
        </Card>
      </Reveal>
    </div>
  );
}
