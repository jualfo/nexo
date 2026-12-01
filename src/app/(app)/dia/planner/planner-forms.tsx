"use client";

import { useNotify } from "@/components/ui/notify";
import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { addBlock, deleteBlock } from "../actions";
import { AREAS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DateField, SelectField, TimeField } from "@/components/ui/arc-fields";
import { Badge } from "@/components/ui/badge";

type Block = { id: number; title: string; area: string; start_time: string; end_time: string };

export function BlockItem({ block }: { block: Block }) {
  const [pending, start] = useTransition();
  return (
    <li className={`group relative rounded-xl border bg-surface-2 p-3 ${pending ? "opacity-50" : ""}`}>
      <span className="absolute -left-[27px] top-4 h-3 w-3 rounded-full border-2 border-background bg-accent" />
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs tabular-nums text-muted">
            {block.start_time} – {block.end_time}
          </p>
          <p className="font-medium">{block.title}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge>{block.area}</Badge>
          <button
            onClick={() => start(() => deleteBlock(block.id))}
            className="rounded-md p-1 text-muted opacity-0 transition-opacity hover:text-danger group-hover:opacity-100 focus:opacity-100"
            aria-label="Eliminar bloque"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </li>
  );
}

export function NewBlockForm({ date }: { date: string }) {
  const notify = useNotify();
  const [round, setRound] = useState(0);
  return (
    <form
      action={async (fd) => {
        try {
          await addBlock(fd);
          setRound((r) => r + 1);
          notify.success("Bloque agregado");
        } catch {
          notify.error();
        }
      }}
      className="space-y-4"
    >
      <div key={`${date}-${round}`} className="space-y-4">
        <Input name="title" placeholder="Ej. Revisión semanal" required maxLength={160} aria-label="Título" />
        <DateField name="block_date" label="Fecha" defaultValue={date} />
        <div className="grid grid-cols-2 gap-3">
          <TimeField name="start_time" label="Inicio" defaultValue="09:00" />
          <TimeField name="end_time" label="Fin" defaultValue="10:00" />
        </div>
        <SelectField name="area" label="Área" defaultValue={AREAS[0]} options={AREAS.map((a) => ({ value: a, label: a }))} />
      </div>
      <Button type="submit" className="w-full">
        <Plus className="h-4 w-4" /> Agregar bloque
      </Button>
    </form>
  );
}
