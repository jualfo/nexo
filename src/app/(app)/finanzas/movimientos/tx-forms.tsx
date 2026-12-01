"use client";

import { useNotify } from "@/components/ui/notify";
import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { addTransaction, deleteTransaction } from "../actions";
import { CATEGORIES, INCOME_CATEGORIES } from "@/lib/finance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/fields";
import { DateField, MoneyField, SegmentedField, SelectField, SwitchField } from "@/components/ui/arc-fields";
import { cn, todayISO } from "@/lib/utils";

type Opt = { id: number; name: string };

export function NewTransactionForm({ accounts, members }: { accounts: Opt[]; members: Opt[] }) {
  const notify = useNotify();
  const [type, setType] = useState<"out" | "in">("out");
  const [round, setRound] = useState(0);
  const cats: readonly string[] = type === "out" ? CATEGORIES : INCOME_CATEGORIES;

  return (
    <form
      action={async (fd) => {
        try {
          await addTransaction(fd);
          setRound((r) => r + 1);
          notify.success(type === "out" ? "Gasto guardado" : "Ingreso guardado");
        } catch {
          notify.error();
        }
      }}
      className="space-y-4"
    >
      <SegmentedField
        name="type"
        label="Tipo de movimiento"
        value={type}
        onValueChange={(v) => setType(v as "out" | "in")}
        options={[
          { value: "out", label: "Gasto" },
          { value: "in", label: "Ingreso" },
        ]}
      />
      <div key={`${round}-${type}`} className="space-y-4">
        <MoneyField name="amount" label="Monto" />
        <Input name="description" required maxLength={160} placeholder={type === "out" ? "¿En qué?" : "¿De dónde?"} aria-label="Descripción" />
        <SelectField name="category" label="Categoría" defaultValue={cats[0]} options={cats.map((c) => ({ value: c, label: c }))} />
        <DateField name="occurred_at" label="Fecha" defaultValue={todayISO()} />
        <SelectField name="account_id" label="Cuenta" defaultValue={String(accounts[0]?.id ?? "")} options={accounts.map((a) => ({ value: String(a.id), label: a.name }))} />
        {members.length > 0 && (
          <>
            <SelectField
              name="member_id"
              label="¿Quién lo pagó?"
              placeholder="Opcional"
              options={members.map((m) => ({ value: String(m.id), label: m.name }))}
            />
            <SwitchField name="shared" label="Gasto compartido de la casa" />
          </>
        )}
      </div>
      <Button type="submit" className="w-full" size="lg">Guardar</Button>
    </form>
  );
}

export function TxFilters({
  accounts,
  categories,
  current,
}: {
  accounts: Opt[];
  categories: readonly string[];
  current: { m: string; a: number | null; c: string | null; q: string | null };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const go = (patch: Partial<{ a: string; c: string; q: string }>) => {
    const p = new URLSearchParams({ m: current.m });
    const next = { a: current.a ? String(current.a) : "", c: current.c ?? "", q: current.q ?? "", ...patch };
    Object.entries(next).forEach(([k, v]) => v && p.set(k, v));
    router.push(`${pathname}?${p.toString()}`, { scroll: false });
  };

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_180px_180px]">
      <form
        className="relative col-span-2 sm:col-span-1"
        onSubmit={(e) => {
          e.preventDefault();
          go({ q: String(new FormData(e.currentTarget).get("q") ?? "") });
        }}
      >
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <Input name="q" defaultValue={current.q ?? ""} placeholder="Buscar…" className="pl-10 pr-9" />
        {current.q && (
          <button type="button" onClick={() => go({ q: "" })} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted" aria-label="Limpiar búsqueda">
            <X className="h-4 w-4" />
          </button>
        )}
      </form>
      <Select value={current.a ?? ""} onChange={(e) => go({ a: e.target.value })} aria-label="Cuenta">
        <option value="">Todas las cuentas</option>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>{a.name}</option>
        ))}
      </Select>
      <Select value={current.c ?? ""} onChange={(e) => go({ c: e.target.value })} aria-label="Categoría">
        <option value="">Todas las categorías</option>
        {categories.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </Select>
    </div>
  );
}

export function DeleteTx({ id }: { id: number }) {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() => start(() => deleteTransaction(id))}
      disabled={pending}
      className="-mr-2 rounded-md p-1.5 text-muted opacity-60 transition-opacity hover:text-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
      aria-label="Eliminar movimiento"
    >
      <X className="h-4 w-4" />
    </button>
  );
}
