"use client";

import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { useNotify } from "@/components/ui/notify";
import { useRef, useTransition } from "react";
import { Minus, Plus } from "lucide-react";
import { addGoal, deleteGoal, stepGoal } from "../actions";
import { AREAS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function GoalControls({ id, target }: { id: number; target: number }) {
  const [pending, start] = useTransition();
  const step = Math.max(1, Math.round(target / 20));
  return (
    <div className="flex items-center gap-1.5 border-t pt-3">
      <Button variant="secondary" size="sm" disabled={pending} onClick={() => start(() => stepGoal(id, -step))} aria-label="Restar progreso">
        <Minus className="h-3.5 w-3.5" />
      </Button>
      <Button variant="secondary" size="sm" disabled={pending} onClick={() => start(() => stepGoal(id, step))}>
        <Plus className="h-3.5 w-3.5" /> {step}
      </Button>
      <ConfirmDelete className="ml-auto" action={() => deleteGoal(id)} prompt="¿Eliminar meta?" />
    </div>
  );
}

export function NewGoalForm() {
  const notify = useNotify();
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      action={async (fd) => {
        await addGoal(fd);
        ref.current?.reset();
        notify.success("Meta creada");
      }}
      className="flex h-full flex-col gap-3"
    >
      <p className="font-semibold">Nueva meta</p>
      <Input name="title" placeholder="Ej. Correr 10 km" required maxLength={200} />
      <div className="grid grid-cols-2 gap-2">
        <select name="area" className="h-11 rounded-xl border bg-surface px-3 text-sm">
          {AREAS.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <Input name="target" type="number" min={1} defaultValue={100} aria-label="Objetivo" />
      </div>
      <Input name="due_date" type="date" aria-label="Fecha límite" />
      <Button type="submit" className="mt-auto">
        <Plus className="h-4 w-4" /> Agregar meta
      </Button>
    </form>
  );
}
