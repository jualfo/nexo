import type { Metadata } from "next";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import Link from "next/link";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cn, money } from "@/lib/utils";
import { ACCOUNT_KINDS, type AccountKind } from "@/lib/finance";
import { Card, CardHeader, Stat } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState, Select } from "@/components/ui/fields";
import { ResetForm } from "@/components/ui/reset-form";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { ComboField, DateField, MoneyField, NumberInputField, SelectField } from "@/components/ui/arc-fields";
import { MobileSheet } from "@/components/ui/mobile-sheet";

import { addAccount, deleteAccount } from "../actions";

export const metadata: Metadata = { title: "Tarjetas y cuentas" };

export default async function TarjetasPage() {
  const u = await requireUser();
  const accounts = await query<{ id: number; name: string; kind: AccountKind; last4: string | null; balance: number; month_in: number; month_out: number; n: number }>(
    `SELECT a.id, a.name, a.kind, a.last4,
            a.opening_balance + COALESCE(SUM(t.amount),0) AS balance,
            COALESCE(SUM(CASE WHEN t.amount > 0 AND t.occurred_at >= DATE_FORMAT(CURDATE(),'%Y-%m-01') THEN t.amount END),0) AS month_in,
            COALESCE(SUM(CASE WHEN t.amount < 0 AND t.occurred_at >= DATE_FORMAT(CURDATE(),'%Y-%m-01') THEN -t.amount END),0) AS month_out,
            COUNT(t.id) AS n
     FROM accounts a LEFT JOIN transactions t ON t.account_id = a.id
     WHERE a.user_id = ? GROUP BY a.id ORDER BY a.id`,
    [u.uid],
  );
  const assets = accounts.filter((a) => a.kind !== "credit").reduce((s, a) => s + Number(a.balance), 0);
  const debt = accounts.filter((a) => a.kind === "credit").reduce((s, a) => s + Math.min(0, Number(a.balance)), 0);

  const form = (
    <ResetForm action={addAccount} success="Cuenta agregada" className="space-y-4">
      <Input name="name" required maxLength={80} placeholder="Ej. Popular corriente" aria-label="Nombre" />
      <SelectField name="kind" label="Tipo" defaultValue="checking" options={Object.entries(ACCOUNT_KINDS).map(([k, v]) => ({ value: k, label: v }))} />
      <Input name="last4" inputMode="numeric" pattern="\d{4}" maxLength={4} placeholder="Últimos 4 dígitos (opcional)" aria-label="Últimos 4 dígitos" />
      <MoneyField name="opening_balance" label="Saldo actual" quickAdd={[]} />
      <Button type="submit" className="w-full">Agregar</Button>
    </ResetForm>
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Tarjetas y cuentas" description="Dónde está tu dinero, cuenta por cuenta." />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        <Reveal i={1}><Stat label="Disponible" value={money(assets)} tone="accent" /></Reveal>
        <Reveal i={2}><Stat label="Deuda en tarjetas" value={money(Math.abs(debt))} tone={debt < 0 ? "warning" : "default"} /></Reveal>
        <Reveal i={3} className="col-span-2 xl:col-span-1"><Stat label="Patrimonio líquido" value={money(assets + debt)} /></Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="grid grid-cols-1 content-start gap-4 sm:grid-cols-2 xl:col-span-2">
          {accounts.map((a, i) => (
            <Reveal key={a.id} i={i + 4}>
              <div className="space-y-3">
                <div
                  className={cn(
                    "relative flex aspect-[1.6] flex-col justify-between overflow-hidden rounded-2xl p-5",
                    a.kind === "credit"
                      ? "bg-foreground text-background"
                      : "bg-[linear-gradient(135deg,var(--accent),color-mix(in_oklab,var(--accent)_55%,black))] text-accent-foreground",
                  )}
                >
                  <div className="flex items-center justify-between text-sm opacity-90">
                    <span className="truncate">{a.name}</span>
                    <span>{ACCOUNT_KINDS[a.kind]}</span>
                  </div>
                  <div>
                    <p className="text-xs opacity-75">{a.kind === "credit" ? "Saldo usado" : "Saldo"}</p>
                    <p className="text-2xl font-semibold tabular-nums sm:text-3xl">{money(Number(a.balance))}</p>
                  </div>
                  <p className="font-mono text-sm tracking-widest opacity-90">•••• {a.last4 ?? "----"}</p>
                </div>
                <div className="flex items-center gap-3 px-1 text-sm">
                  <span className="text-accent-strong">+{money(Number(a.month_in), { compact: true })}</span>
                  <span className="text-muted">−{money(Number(a.month_out), { compact: true })}</span>
                  <span className="text-xs text-muted">este mes</span>
                  <Link href={`/finanzas/movimientos?a=${a.id}`} className="ml-auto text-xs text-accent-strong hover:underline">
                    {a.n} movimientos
                  </Link>
                  {a.n === 0 && (
                    <ConfirmDelete action={deleteAccount.bind(null, a.id)} prompt="¿Eliminar cuenta?" />
                  )}
                </div>
              </div>
            </Reveal>
          ))}
          {!accounts.length && <div className="sm:col-span-2"><EmptyState title="Aún no tienes cuentas" hint="Agrega tu primera cuenta o tarjeta." /></div>}
        </div>
        <Reveal className="hidden xl:block" i={3}>
          <Card>
            <CardHeader title="Nueva cuenta o tarjeta" />
            {form}
          </Card>
        </Reveal>
      </div>
      <MobileSheet title="Nueva cuenta o tarjeta" label="Agregar cuenta">
        {form}
      </MobileSheet>
    </div>
  );
}
