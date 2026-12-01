"use client";

import { useNotify } from "@/components/ui/notify";
import { useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { addTransaction, deleteTransaction } from "../actions";
import { CATEGORIES, INCOME_CATEGORIES } from "@/lib/finance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/fields";
import { cn, todayISO } from "@/lib/utils";

type Opt = { id: number; name: string };

export function NewTransactionForm({ accounts, members }: { accounts: Opt[]; members: Opt[] }) {
  const notify = useNotify();
  const ref = useRef<HTMLFormElement>(null);
  const [type, setType] = useState<"out" | "in">("out");
  const cats: readonly string[] = type === "out" ? CATEGORIES : INCOME_CATEGORIES;

  return (
    <form
      ref={ref}
      action={async (fd) => {
        await addTransaction(fd);
        ref.current?.reset();
        notify.success(type === "out" ? "Gasto guardado" : "Ingreso guardado");
      }}
      className="space-y-3"
    >
      <input type="hidden" name="type" value={type} />
      <div className="grid grid-cols-2 rounded-xl border bg-surface-2 p-1">
        {(["out", "in"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setType(t)}
            className={cn("h-9 rounded-lg text-sm transition-colors", type === t ? "bg-surface font-medium shadow-sm" : "text-muted")}
          >
            {t === "out" ? "Gasto" : "Ingreso"}
          </button>
        ))}
      </div>
      <Input name="amount" type="number" inputMode="decimal" min={0.01} step="0.01" required placeholder="Monto" className="text-lg font-semibold" />
      <Input name="description" required maxLength={160} placeholder={type === "out" ? "¿En qué?" : "¿De dónde?"} />
      <div className="grid grid-cols-2 gap-2">
        <Select name="category" key={type} defaultValue={cats[0]}>
          {cats.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Input name="occurred_at" type="date" defaultValue={todayISO()} aria-label="Fecha" />
      </div>
      <Select name="account_id" defaultValue={accounts[0]?.id}>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>{a.name}</option>
        ))}
      </Select>
      {members.length > 0 && (
        <div className="grid grid-cols-[1fr_auto] items-center gap-2">
          <Select name="member_id" defaultValue="">
            <option value="">¿Quién? (opcional)</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </Select>
          <label className="flex h-11 items-center gap-2 rounded-xl border px-3 text-sm">
            <input type="checkbox" name="shared" value="1" className="h-4 w-4 accent-[var(--accent)]" /> Compartido
          </label>
        </div>
      )}
      <Button type="submit" className="w-full">Guardar</Button>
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
