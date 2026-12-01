"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, X } from "lucide-react";
import { addInvoice } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Select } from "@/components/ui/fields";
import { money } from "@/lib/utils";

type Line = { key: number; description: string; qty: number; price: number };

export function NewInvoiceForm({ clients }: { clients: { id: number; name: string }[] }) {
  const [lines, setLines] = useState<Line[]>([{ key: 1, description: "", qty: 1, price: 0 }]);
  const total = lines.reduce((s, l) => s + (l.qty || 0) * (l.price || 0), 0);
  const update = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  return (
    <form action={addInvoice} className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Cliente">
          <Select name="client_id" required defaultValue="">
            <option value="" disabled>Elige…</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Concepto">
          <Input name="title" required maxLength={200} placeholder="Ej. Campaña de diciembre" />
        </Field>
        <Field label="Vence en (días)">
          <Input name="due_days" type="number" min={0} max={365} defaultValue={30} />
        </Field>
      </div>

      <div className="space-y-2">
        <div className="hidden grid-cols-[1fr_90px_140px_120px_36px] gap-2 px-1 text-xs text-muted sm:grid">
          <span>Descripción</span><span>Cant.</span><span>Precio</span><span className="text-right">Importe</span><span />
        </div>
        {lines.map((l) => (
          <div key={l.key} className="grid grid-cols-[1fr_70px_110px] items-center gap-2 sm:grid-cols-[1fr_90px_140px_120px_36px]">
            <Input name="item_description" required placeholder="Descripción" value={l.description} onChange={(e) => update(l.key, { description: e.target.value })} />
            <Input name="item_qty" type="number" min={0} step="0.01" value={l.qty} onChange={(e) => update(l.key, { qty: Number(e.target.value) })} />
            <Input name="item_price" type="number" min={0} step="0.01" value={l.price} onChange={(e) => update(l.key, { price: Number(e.target.value) })} />
            <p className="hidden text-right text-sm tabular-nums sm:block">{money((l.qty || 0) * (l.price || 0))}</p>
            <button
              type="button"
              aria-label="Quitar línea"
              disabled={lines.length === 1}
              onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}
              className="hidden h-9 w-9 place-items-center rounded-lg text-muted hover:text-danger disabled:opacity-30 sm:grid"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setLines((ls) => [...ls, { key: Math.max(...ls.map((x) => x.key)) + 1, description: "", qty: 1, price: 0 }])}
        >
          <Plus className="h-3.5 w-3.5" /> Agregar línea
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p className="text-lg">
          Total <span className="font-semibold tabular-nums">{money(total, { decimals: true })}</span>
        </p>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">
          <Link href="/negocio/facturas" className="inline-flex h-10 items-center rounded-xl px-4 text-sm text-muted hover:bg-surface-2">Cancelar</Link>
          <Button type="submit" variant="secondary">Guardar borrador</Button>
          <Button type="submit" name="send" value="1">Guardar y marcar enviada</Button>
        </div>
      </div>
    </form>
  );
}
