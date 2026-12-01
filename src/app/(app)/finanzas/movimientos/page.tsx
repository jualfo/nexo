import type { Metadata } from "next";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cn, money } from "@/lib/utils";
import { fmt } from "@/lib/dates";
import { CATEGORIES, CATEGORY_COLORS, monthRange } from "@/lib/finance";
import { Card, Stat } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/fields";
import { MonthNav } from "@/components/ui/month-nav";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { DeleteTx, NewTransactionForm, TxFilters } from "./tx-forms";

export const metadata: Metadata = { title: "Movimientos" };

export default async function MovimientosPage({ searchParams }: { searchParams: Promise<{ m?: string; a?: string; c?: string; q?: string }> }) {
  const u = await requireUser();
  const sp = await searchParams;
  const range = monthRange(sp.m);
  const accountId = Number(sp.a) || null;
  const category = sp.c && sp.c.length <= 40 ? sp.c : null;
  const q = sp.q?.trim().slice(0, 80) || null;

  const where = ["t.user_id = ?", "t.occurred_at BETWEEN ? AND ?"];
  const params: unknown[] = [u.uid, range.start, range.end];
  if (accountId) { where.push("t.account_id = ?"); params.push(accountId); }
  if (category) { where.push("t.category = ?"); params.push(category); }
  if (q) { where.push("t.description LIKE ?"); params.push(`%${q}%`); }

  const [rows, accounts, members] = await Promise.all([
    query<{ id: number; description: string; category: string; amount: number; occurred_at: string; account: string; member: string | null; shared: number }>(
      `SELECT t.id, t.description, t.category, t.amount, t.occurred_at, a.name AS account, m.name AS member, t.shared
       FROM transactions t JOIN accounts a ON a.id = t.account_id LEFT JOIN household_members m ON m.id = t.member_id
       WHERE ${where.join(" AND ")} ORDER BY t.occurred_at DESC, t.id DESC LIMIT 500`,
      params,
    ),
    query<{ id: number; name: string }>("SELECT id, name FROM accounts WHERE user_id = ? ORDER BY id", [u.uid]),
    query<{ id: number; name: string }>("SELECT id, name FROM household_members WHERE user_id = ? ORDER BY id", [u.uid]),
  ]);

  const income = rows.filter((r) => Number(r.amount) > 0).reduce((s, r) => s + Number(r.amount), 0);
  const spend = rows.filter((r) => Number(r.amount) < 0).reduce((s, r) => s - Number(r.amount), 0);
  const groups = new Map<string, typeof rows>();
  for (const r of rows) {
    const d = String(r.occurred_at).slice(0, 10);
    if (!groups.has(d)) groups.set(d, []);
    groups.get(d)!.push(r);
  }
  const keep = [accountId && `&a=${accountId}`, category && `&c=${encodeURIComponent(category)}`, q && `&q=${encodeURIComponent(q)}`].filter(Boolean).join("");

  return (
    <div className="space-y-6">
      <PageHeader title="Movimientos" description="Cada peso que entra y sale." action={<MonthNav base="/finanzas/movimientos" {...range} extra={keep} />} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        <Reveal i={1}><Stat label="Entró" value={money(income)} tone="accent" /></Reveal>
        <Reveal i={2}><Stat label="Salió" value={money(spend)} /></Reveal>
        <Reveal i={3} className="col-span-2 xl:col-span-1"><Stat label="Neto" value={money(income - spend)} tone={income - spend < 0 ? "danger" : "default"} sub={`${rows.length} movimientos`} /></Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Reveal i={4}>
            <TxFilters accounts={accounts} categories={[...CATEGORIES, "Ingresos", "Ahorro"]} current={{ m: range.ym, a: accountId, c: category, q }} />
          </Reveal>
          <Reveal i={5}>
            <Card className="p-0">
              {rows.length ? (
                [...groups.entries()].map(([d, items]) => (
                  <section key={d}>
                    <p className="sticky top-[calc(7.5rem+env(safe-area-inset-top))] z-10 border-b bg-surface-2/95 px-5 py-1.5 text-xs font-medium capitalize text-muted backdrop-blur lg:top-[calc(4rem+env(safe-area-inset-top))]">
                      {fmt(d, { weekday: "long", day: "numeric", month: "long" })}
                    </p>
                    <ul className="divide-y">
                      {items.map((r) => (
                        <li key={r.id} className="group flex items-center gap-3 px-5 py-3">
                          <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: Number(r.amount) > 0 ? "var(--accent)" : CATEGORY_COLORS[r.category] ?? "var(--muted)" }} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{r.description}</p>
                            <p className="truncate text-xs text-muted">
                              {r.category} · {r.account}
                              {r.member ? ` · ${r.member}` : ""}
                            </p>
                          </div>
                          {!!r.shared && <Badge className="hidden sm:inline-flex">Compartido</Badge>}
                          <p className={cn("text-right text-sm font-semibold tabular-nums", Number(r.amount) > 0 && "text-accent")}>
                            {Number(r.amount) > 0 ? "+" : ""}
                            {money(Number(r.amount))}
                          </p>
                          <DeleteTx id={r.id} />
                        </li>
                      ))}
                    </ul>
                  </section>
                ))
              ) : (
                <div className="p-5"><EmptyState title="Sin movimientos" hint="Cambia el mes o los filtros, o registra uno nuevo." /></div>
              )}
            </Card>
          </Reveal>
        </div>
        <Reveal i={4}>
          <Card className="xl:sticky xl:top-24">
            <p className="mb-3 font-semibold">Nuevo movimiento</p>
            {accounts.length ? (
              <NewTransactionForm accounts={accounts} members={members} />
            ) : (
              <p className="text-sm text-muted">Primero agrega una cuenta en Tarjetas.</p>
            )}
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
