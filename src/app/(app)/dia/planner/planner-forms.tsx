"use client";

import { useNotify } from "@/components/ui/notify";
import { useRef, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { addBlock, deleteBlock } from "../actions";
import { AREAS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      key={date}
      action={async (fd) => {
        await addBlock(fd);
        ref.current?.reset();
        notify.success("Bloque agregado");
      }}
      className="space-y-3"
    >
      <Input name="title" placeholder="Ej. Revisión semanal" required maxLength={160} />
      <Input name="block_date" type="date" defaultValue={date} required aria-label="Fecha" />
      <div className="grid grid-cols-2 gap-2">
        <Input name="start_time" type="time" defaultValue="09:00" required aria-label="Inicio" />
        <Input name="end_time" type="time" defaultValue="10:00" required aria-label="Fin" />
      </div>
      <select name="area" className="h-11 w-full rounded-xl border bg-surface px-3 text-sm">
        {AREAS.map((a) => (
          <option key={a}>{a}</option>
        ))}
      </select>
      <Button type="submit" className="w-full">
        <Plus className="h-4 w-4" /> Agregar bloque
      </Button>
    </form>
  );
}
