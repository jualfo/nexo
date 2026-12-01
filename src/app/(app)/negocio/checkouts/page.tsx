import type { Metadata } from "next";
import { headers } from "next/headers";
import { CheckCircle2, Eye, Power } from "lucide-react";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cn, money, pct } from "@/lib/utils";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState, Textarea } from "@/components/ui/fields";
import { ActionButton } from "@/components/ui/action-button";
import { ResetForm } from "@/components/ui/reset-form";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { ComboField, DateField, MoneyField, NumberInputField, SelectField } from "@/components/ui/arc-fields";
import { MobileSheet } from "@/components/ui/mobile-sheet";

import { CopyLink } from "./copy-link";
import { addPaymentLink, recordLinkPayment, togglePaymentLink } from "../actions";

export const metadata: Metadata = { title: "Links de pago" };

export default async function CheckoutsPage() {
  const u = await requireUser();
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const links = await query<{ id: number; slug: string; title: string; description: string | null; amount: number; active: number; views: number; paid_count: number }>(
    "SELECT id, slug, title, description, amount, active, views, paid_count FROM payment_links WHERE user_id = ? ORDER BY active DESC, created_at DESC",
    [u.uid],
  );
  const collected = links.reduce((s, l) => s + Number(l.amount) * l.paid_count, 0);
  const views = links.reduce((s, l) => s + l.views, 0);
  const paid = links.reduce((s, l) => s + l.paid_count, 0);

  const form = (
    <ResetForm action={addPaymentLink} success="Link creado" className="space-y-4">
      <Input name="title" required maxLength={160} placeholder="Ej. Sesión de fotos (1 hora)" aria-label="Concepto" />
      <MoneyField name="amount" label="Monto" quickAdd={[1000, 2500, 5000]} />
      <Textarea name="description" maxLength={500} placeholder="Detalles o instrucciones (opcional)" aria-label="Detalles" />
      <Button type="submit" className="w-full">Crear link</Button>
    </ResetForm>
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Links de pago" description="Comparte un enlace con el monto y los datos para pagarte." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Reveal i={1}><Stat label="Cobrado por links" value={money(collected)} tone="accent" sub={`${paid} pagos`} /></Reveal>
        <Reveal i={2}><Stat label="Visitas" value={views} sub={`${links.filter((l) => l.active).length} links activos`} /></Reveal>
        <Reveal i={3}><Stat label="Conversión" value={`${pct(paid, views)}%`} sub="pagos / visitas" /></Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="grid grid-cols-1 content-start gap-4 sm:grid-cols-2 xl:col-span-2">
          {links.map((l, i) => (
            <Reveal key={l.id} i={i + 4}>
              <Card className={cn("flex h-full flex-col gap-3", !l.active && "opacity-60")}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{l.title}</p>
                    {l.description && <p className="line-clamp-2 text-sm text-muted">{l.description}</p>}
                  </div>
                  <p className="text-lg font-semibold tabular-nums">{money(Number(l.amount))}</p>
                </div>
                <CopyLink url={`${origin}/pagar/${l.slug}`} />
                <div className="flex items-center gap-4 text-xs text-muted">
                  <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {l.views} visitas</span>
                  <span>{l.paid_count} pagos</span>
                  <Badge tone={l.active ? "accent" : "neutral"} className="ml-auto">{l.active ? "Activo" : "Apagado"}</Badge>
                </div>
                <div className="mt-auto flex gap-2 border-t pt-3">
                  <ActionButton size="sm" variant="secondary" action={recordLinkPayment.bind(null, l.id)} title="Registra un pago recibido por este link">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Registrar pago
                  </ActionButton>
                  <ActionButton size="sm" variant="ghost" className="ml-auto" action={togglePaymentLink.bind(null, l.id)}>
                    <Power className="h-3.5 w-3.5" /> {l.active ? "Apagar" : "Activar"}
                  </ActionButton>
                </div>
              </Card>
            </Reveal>
          ))}
          {!links.length && (
            <div className="sm:col-span-2"><EmptyState title="Sin links de pago" hint="Crea el primero y compártelo por WhatsApp o correo." /></div>
          )}
        </div>
        <Reveal className="hidden xl:block" i={3}>
          <Card>
            <CardHeader title="Nuevo link" />
            {form}
          </Card>
        </Reveal>
      </div>
      <MobileSheet title="Nuevo link de pago" label="Nuevo link de pago">
        {form}
      </MobileSheet>
    </div>
  );
}
