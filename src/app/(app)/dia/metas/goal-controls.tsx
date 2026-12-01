"use client";

import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { useNotify } from "@/components/ui/notify";
import { useState, useTransition } from "react";
import { Minus, Plus } from "lucide-react";
import { addGoal, deleteGoal, stepGoal } from "../actions";
import { AREAS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DateField, NumberInputField, SelectField } from "@/components/ui/arc-fields";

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
  const [round, setRound] = useState(0);
  return (
    <form
      action={async (fd) => {
        try {
          await addGoal(fd);
          setRound((r) => r + 1);
          notify.success("Meta creada");
        } catch {
          notify.error();
        }
      }}
      className="flex h-full flex-col gap-4"
    >
      <p className="font-semibold">Nueva meta</p>
      <div key={round} className="flex flex-col gap-4">
        <Input name="title" placeholder="Ej. Correr 10 km" required maxLength={200} aria-label="Meta" />
        <SelectField name="area" label="Área" defaultValue={AREAS[0]} options={AREAS.map((a) => ({ value: a, label: a }))} />
        <NumberInputField name="target" label="Objetivo" defaultValue={100} min={1} max={100000} />
        <DateField name="due_date" label="Fecha límite (opcional)" />
      </div>
      <Button type="submit" className="mt-auto">
        <Plus className="h-4 w-4" /> Agregar meta
      </Button>
    </form>
  );
}
